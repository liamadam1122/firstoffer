import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";

/**
 * Stripe webhook stub — verifies signatures when STRIPE_WEBHOOK_SECRET is set.
 * Subscription state for this demo is confirmed client-side via /api/billing/status
 * after Checkout success (session_id). Wire a DB here when you add accounts.
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json(
      {
        ok: false,
        note: "Webhook received but STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET missing.",
      },
      { status: 503 },
    );
  }

  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ ok: false, error: "no signature" }, { status: 400 });
  }

  try {
    const event = stripe.webhooks.constructEvent(body, sig, secret);
    // Acknowledge. Persist to your DB when auth lands.
    if (
      event.type === "checkout.session.completed" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      // no-op storage in local demo
    }
    return NextResponse.json({ ok: true, type: event.type });
  } catch (err) {
    const message = err instanceof Error ? err.message : "verify failed";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
