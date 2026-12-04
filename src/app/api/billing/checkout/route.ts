import { NextResponse } from "next/server";
import {
  appBaseUrl,
  getStripe,
  priceIdFor,
  stripeConfigured,
  type CheckoutPlan,
} from "@/lib/stripe";

export async function POST(req: Request) {
  if (!stripeConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        demo: true,
        error:
          "Stripe isn’t connected yet. Add STRIPE_SECRET_KEY, STRIPE_PRICE_WEEKLY, and STRIPE_PRICE_MONTHLY — we won’t pretend a charge went through.",
      },
      { status: 503 },
    );
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      { ok: false, demo: true, error: "Stripe secret missing." },
      { status: 503 },
    );
  }

  let plan: CheckoutPlan = "monthly";
  let clientRef = "anon";
  try {
    const body = (await req.json()) as { plan?: string; clientRef?: string };
    if (body.plan === "weekly" || body.plan === "monthly") plan = body.plan;
    if (body.clientRef) clientRef = String(body.clientRef).slice(0, 80);
  } catch {
    // defaults
  }

  const price = priceIdFor(plan);
  if (!price) {
    return NextResponse.json(
      { ok: false, demo: true, error: `Missing price id for ${plan}.` },
      { status: 503 },
    );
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
    allow_promotion_codes: true,
  });

  return NextResponse.json({
    ok: true,
    demo: false,
    url: session.url,
    sessionId: session.id,
  });
}
