import { NextResponse } from "next/server";
import { sessionUser, type SessionUser } from "@/lib/auth/session";
import { UID_KEY, accountPlan, ensureCustomer } from "@/lib/billing-account";
import {
  amountAllowed,
  appBaseUrl,
  getStripe,
  isCheckoutPlan,
  PLAN_CENTS,
  priceIdFor,
  quantityAllowed,
  stripeConfigured,
  type CheckoutPlan,
} from "@/lib/stripe";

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
    const expected = PLAN_CENTS[plan];
    if (listed.unit_amount !== expected || listed.currency !== "usd") {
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
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customer.id,
      line_items: [{ price, quantity: 1 }],
      success_url: `${base}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/billing?canceled=1`,
      client_reference_id: user.uid,
      metadata: { plan, [UID_KEY]: user.uid },
      subscription_data: {
        metadata: { plan, [UID_KEY]: user.uid },
      },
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
