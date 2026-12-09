import { NextResponse } from "next/server";
import { normalizeClientRef } from "@/lib/billing-auth";
import {
  amountAllowed,
  appBaseUrl,
  getStripe,
  isCheckoutPlan,
  PLAN_CENTS,
  PLAN_CURRENCY,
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

  // Sold plan is monthly (€5). Ignore other plan labels from older clients.
  const plan: CheckoutPlan =
    body.plan === "weekly" && process.env.STRIPE_PRICE_WEEKLY
      ? "weekly"
      : "monthly";
  if (!isCheckoutPlan(plan)) {
    return NextResponse.json({ ok: false, error: "Choose the monthly plan." }, { status: 400 });
  }
  if (!amountAllowed(plan, body.amount) || !quantityAllowed(body.quantity)) {
    return NextResponse.json(
      { ok: false, error: "That isn’t a price we charge." },
      { status: 400 },
    );
  }

  const clientRef = normalizeClientRef(body.clientRef);
  if (!clientRef) {
    return NextResponse.json(
      { ok: false, error: "This browser isn’t set up for checkout." },
      { status: 400 },
    );
  }

  const outcome = await oneCharge(clientRef, () =>
    startCheckout(req, plan, clientRef),
  );
  return NextResponse.json(outcome.body, { status: outcome.status });
}

async function startCheckout(req: Request, plan: CheckoutPlan, clientRef: string): Promise<Outcome> {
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
    if (
      listed.unit_amount !== expected ||
      listed.currency !== PLAN_CURRENCY ||
      listed.type !== "recurring"
    ) {
      return {
        status: 400,
        body: { ok: false, error: "That isn’t a price we charge." },
      };
    }

    const base = appBaseUrl(req);
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      success_url: `${base}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/billing?canceled=1`,
      client_reference_id: clientRef,
      metadata: { plan, clientRef },
      subscription_data: {
        metadata: { plan, clientRef },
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
