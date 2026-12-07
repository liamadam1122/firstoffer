import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json(
      { ok: false, active: false, error: "Stripe isn’t connected." },
      { status: 503 },
    );
  }

  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ ok: false, active: false }, { status: 400 });
  }

  try {
    const event = stripe.webhooks.constructEvent(body, sig, secret);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const paid = session.payment_status === "paid" && session.status === "complete";
      return NextResponse.json({ ok: true, active: paid });
    }

    if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      return NextResponse.json({ ok: true, active: false });
    }

    if (
      event.type === "customer.subscription.deleted" ||
      event.type === "customer.subscription.updated"
    ) {
      const sub = event.data.object;
      const ended =
        sub.status === "canceled" ||
        sub.status === "unpaid" ||
        sub.status === "incomplete_expired";
      const active = !ended && (sub.status === "active" || sub.status === "trialing");
      return NextResponse.json({ ok: true, active });
    }

    return NextResponse.json({ ok: true, active: false });
  } catch {
    return NextResponse.json({ ok: false, active: false }, { status: 400 });
  }
}
