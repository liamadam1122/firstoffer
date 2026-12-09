import type Stripe from "stripe";
import {
  normalizeClientRef,
  ownsCheckoutSession,
  ownsSubscription,
} from "@/lib/billing-auth";
import { getStripe, stripeConfigured } from "@/lib/stripe";

export type PaidAccess = {
  paid: boolean;
  plan: "weekly" | "monthly" | null;
};

const LIVE = new Set(["active", "trialing"]);

function paidCheckout(session: Stripe.Checkout.Session): boolean {
  if (session.status === "expired") return false;
  if (session.payment_status !== "paid") return false;
  return session.status === "complete";
}

function planFrom(
  session: Stripe.Checkout.Session,
  sub?: Stripe.Subscription | null,
): "weekly" | "monthly" | null {
  const fromSub = sub?.metadata?.plan;
  const fromSession = session.metadata?.plan;
  const plan = fromSub || fromSession;
  return plan === "weekly" || plan === "monthly" ? plan : null;
}

/**
 * Server-side paid check. Requires an owned Checkout session whose linked
 * Stripe subscription is still active or trialing — not a one-time complete forever.
 */
export async function resolvePaidAccess(input: {
  clientRef?: unknown;
  sessionId?: unknown;
}): Promise<PaidAccess> {
  const clientRef = normalizeClientRef(input.clientRef);
  const sessionId =
    typeof input.sessionId === "string" ? input.sessionId.trim().slice(0, 200) : "";

  if (!stripeConfigured() || !clientRef || !sessionId) {
    return { paid: false, plan: null };
  }

  const stripe = getStripe();
  if (!stripe) return { paid: false, plan: null };

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (!ownsCheckoutSession(session, clientRef) || !paidCheckout(session)) {
      return { paid: false, plan: null };
    }

    const subRef = session.subscription;
    const subId = typeof subRef === "string" ? subRef : subRef?.id;
    if (!subId) return { paid: false, plan: null };

    const sub = await stripe.subscriptions.retrieve(subId);
    if (!ownsSubscription(sub, clientRef)) {
      return { paid: false, plan: null };
    }
    if (!LIVE.has(sub.status)) {
      return { paid: false, plan: null };
    }

    const plan = planFrom(session, sub);
    return { paid: plan != null, plan };
  } catch {
    return { paid: false, plan: null };
  }
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 80);
  }
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 80);
  return "unknown";
}
