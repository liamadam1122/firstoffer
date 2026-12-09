import { NextResponse } from "next/server";
import {
  normalizeClientRef,
  ownsCheckoutSession,
  ownsSubscription,
} from "@/lib/billing-auth";
import { getStripe, stripeConfigured } from "@/lib/stripe";

const ENDED = new Set(["canceled", "unpaid", "incomplete_expired"]);

export async function POST(req: Request) {
  if (!stripeConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        active: false,
        ended: false,
        error: "Stripe isn’t connected, so nothing was charged.",
      },
      { status: 503 },
    );
  }

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        active: false,
        ended: false,
        error: "Stripe isn’t connected, so nothing was charged.",
      },
      { status: 503 },
    );
  }

  let sessionId = "";
  let clientRef: string | null = null;
  try {
    const body = (await req.json()) as {
      sessionId?: unknown;
      clientRef?: unknown;
    };
    if (typeof body.sessionId === "string") sessionId = body.sessionId.slice(0, 200);
    clientRef = normalizeClientRef(body.clientRef);
  } catch {
    sessionId = "";
    clientRef = null;
  }

  if (!sessionId || !clientRef) {
    return NextResponse.json(
      { ok: false, configured: true, active: false, ended: false },
      { status: 400 },
    );
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!ownsCheckoutSession(session, clientRef)) {
      return NextResponse.json(
        { ok: false, configured: true, active: false, ended: false },
        { status: 403 },
      );
    }

    const subRef = session.subscription;
    const subId = typeof subRef === "string" ? subRef : subRef?.id;
    if (!subId) {
      return NextResponse.json({
        ok: false,
        configured: true,
        active: false,
        ended: false,
      });
    }

    const existing = await stripe.subscriptions.retrieve(subId);
    if (!ownsSubscription(existing, clientRef)) {
      return NextResponse.json(
        { ok: false, configured: true, active: false, ended: false },
        { status: 403 },
      );
    }

    const sub = await stripe.subscriptions.cancel(subId);
    const ended = ENDED.has(sub.status);
    const active = !ended && (sub.status === "active" || sub.status === "trialing");
    return NextResponse.json({ ok: true, configured: true, active, ended });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        ended: false,
        error: "Stripe didn’t confirm the cancel, so the plan is still on.",
      },
      { status: 400 },
    );
  }
}
