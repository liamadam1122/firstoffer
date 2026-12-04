import { NextResponse } from "next/server";
import { stripeConfigured, getStripe } from "@/lib/stripe";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("session_id");

  if (!stripeConfigured()) {
    return NextResponse.json({
      configured: false,
      active: false,
      plan: null,
      note: "Stripe keys not set — paywall UI works, charges do not.",
    });
  }

  if (!sessionId) {
    return NextResponse.json({
      configured: true,
      active: false,
      plan: null,
      note: "No checkout session yet.",
    });
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ configured: false, active: false, plan: null });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const paid =
      session.payment_status === "paid" ||
      session.status === "complete";
    const plan =
      (session.metadata?.plan as "weekly" | "monthly" | undefined) || null;
    return NextResponse.json({
      configured: true,
      active: paid,
      plan: paid ? plan : null,
      customerEmail: session.customer_details?.email || null,
    });
  } catch {
    return NextResponse.json(
      { configured: true, active: false, plan: null, error: "session lookup failed" },
      { status: 400 },
    );
  }
}
