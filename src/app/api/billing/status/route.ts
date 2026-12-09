import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  normalizeClientRef,
  ownsCheckoutSession,
} from "@/lib/billing-auth";
import { getStripe, stripeConfigured } from "@/lib/stripe";

function paidSession(session: Stripe.Checkout.Session): boolean {
  if (session.status === "expired") return false;
  if (session.payment_status !== "paid") return false;
  return session.status === "complete";
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("session_id");
  const clientRef = normalizeClientRef(searchParams.get("client_ref"));

  if (!stripeConfigured()) {
    return NextResponse.json({
      configured: false,
      active: false,
      plan: null,
    });
  }

  if (!sessionId || !clientRef) {
    return NextResponse.json({
      configured: true,
      active: false,
      plan: null,
    });
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ configured: false, active: false, plan: null });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!ownsCheckoutSession(session, clientRef)) {
      return NextResponse.json(
        { configured: true, active: false, plan: null },
        { status: 403 },
      );
    }
    const paid = paidSession(session);
    const plan = session.metadata?.plan;
    const known = plan === "weekly" || plan === "monthly" ? plan : null;
    return NextResponse.json({
      configured: true,
      active: paid && known != null,
      plan: paid ? known : null,
    });
  } catch {
    return NextResponse.json(
      { configured: true, active: false, plan: null },
      { status: 400 },
    );
  }
}
