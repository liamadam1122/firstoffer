import { NextResponse } from "next/server";
import { sessionUser, type SessionUser } from "@/lib/auth/session";
import { UID_KEY, accountPlan, ensureCustomer } from "@/lib/billing-account";
import {
  amountAllowed,
  appBaseUrl,
  CHECKOUT_INTEGRATION_ID,
  getStripe,
  isCheckoutPlan,
  PLAN_CURRENCY,
  priceIdFor,
  priceMatches,
  quantityAllowed,
  stripeConfigured,
  taxMode,
  type CheckoutPlan,
} from "@/lib/stripe";
import { PAYWALL_ON } from "@/lib/paywall";
import type Stripe from "stripe";

type Outcome = { status: number; body: Record<string, unknown> };

const inflight = new Map<string, Promise<Outcome>>();
const recent = new Map<string, { at: number; outcome: Outcome }>();

function oneCharge(key: string, run: () => Promise<Outcome>): Promise<Outcome> {
  const hit = recent.get(key);
  if (hit && Date.now() - hit.at < 15000) return Promise.resolve(hit.outcome);
  const pending = inflight.get(key);
  if (pending) return pending;
  const promise = run()
    .then((outcome) => {
      recent.set(key, { at: Date.now(), outcome });
      return outcome;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, promise);
  return promise;
}

export async function POST(req: Request) {
  // Free for everyone: never start a new charge while the paywall is off.
  if (!PAYWALL_ON) {
    return NextResponse.json(
      { ok: false, code: "free", error: "firstoffer is free now. Nothing to pay." },
      { status: 410 },
    );
  }

  let body: {
    plan?: unknown;
    clientRef?: unknown;
    amount?: unknown;
    quantity?: unknown;
  } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    body = {};
  }

  if (!isCheckoutPlan(body.plan)) {
    return NextResponse.json({ ok: false, error: "Choose weekly or monthly." }, { status: 400 });
  }
  const plan: CheckoutPlan = body.plan;
  if (!amountAllowed(plan, body.amount) || !quantityAllowed(body.quantity)) {
    return NextResponse.json(
      { ok: false, error: "That isn’t a price we charge." },
      { status: 400 },
    );
  }

  // The plan belongs to an account, so checkout needs one. The paywall sends
  // people to /login first; this is the server-side guarantee.
  const user = sessionUser(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, code: "signin", error: "Sign in first so the plan is saved to your account." },
      { status: 401 },
    );
  }

  const outcome = await oneCharge(user.uid, () => startCheckout(req, plan, user));
  return NextResponse.json(outcome.body, { status: outcome.status });
}

async function startCheckout(req: Request, plan: CheckoutPlan, user: SessionUser): Promise<Outcome> {
  if (!stripeConfigured()) {
    return {
      status: 503,
      body: { ok: false, error: "Stripe isn’t connected yet, so this can’t charge you." },
    };
  }

  const stripe = getStripe();
  const price = priceIdFor(plan);
  if (!stripe || !price) {
    return {
      status: 503,
      body: { ok: false, error: "Stripe isn’t connected yet, so this can’t charge you." },
    };
  }

  try {
    const listed = await stripe.prices.retrieve(price);
    if (!listed.active || !priceMatches(plan, listed, PLAN_CURRENCY)) {
      return {
        status: 400,
        body: { ok: false, error: "That isn’t a price we charge." },
      };
    }

    // Already paying (another device, or a double tap): don't sell it twice.
    const current = await accountPlan(stripe, user, { fresh: true });
    if (current.paid) {
      return { status: 200, body: { ok: true, already: true, url: null } };
    }

    const customer = await ensureCustomer(stripe, user);
    const base = appBaseUrl(req);
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      customer: customer.id,
      // No payment_method_types: Stripe shows the methods switched on in the
      // Dashboard that fit each buyer (cards, Apple/Google Pay, Link, ...).
      line_items: [{ price, quantity: 1 }],
      success_url: `${base}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/billing?canceled=1`,
      client_reference_id: user.uid,
      metadata: { plan, [UID_KEY]: user.uid },
      subscription_data: {
        metadata: { plan, [UID_KEY]: user.uid },
      },
      integration_identifier: CHECKOUT_INTEGRATION_ID,
    };
    const tax = taxMode();
    if (tax === "managed") {
      // Stripe is the merchant of record: it works out, collects and pays the tax.
      params.managed_payments = { enabled: true };
    } else if (tax === "automatic") {
      params.automatic_tax = { enabled: true };
      // The customer already exists, so save the address typed at checkout
      // and tax that one (not an older saved address).
      params.customer_update = { address: "auto", name: "auto" };
      params.billing_address_collection = "required";
    }
    const session = await stripe.checkout.sessions.create(params, {
      // A retried request (flaky network, double tap on another instance) reuses the same session.
      idempotencyKey: `fo-checkout-${user.uid}-${plan}-${Math.floor(Date.now() / 60_000)}`,
    });

    return {
      status: 200,
      body: {
        ok: true,
        url: session.url,
        sessionId: session.id,
      },
    };
  } catch {
    return {
      status: 502,
      body: { ok: false, error: "Stripe didn’t open checkout." },
    };
  }
}
