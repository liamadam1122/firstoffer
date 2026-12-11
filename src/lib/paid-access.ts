import type Stripe from "stripe";
import { normalizeClientRef, ownsCheckoutSession } from "@/lib/billing-auth";
import { hasDevAccess } from "@/lib/dev-access";
import { getStripe, stripeConfigured } from "@/lib/stripe";

export type PaidAccess = {
  paid: boolean;
  plan: "weekly" | "monthly" | null;
};

/** Subscription states that still get access. past_due keeps it while Stripe retries the card. */
const LIVE_SUBSCRIPTION = new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"]);

/**
 * A finished, paid checkout whose subscription is still running.
 * Retrieve the session with `expand: ["subscription"]` so a canceled plan stops access.
 */
export function paidSession(session: Stripe.Checkout.Session): boolean {
  if (session.status === "expired") return false;
  if (session.payment_status !== "paid") return false;
  if (session.status !== "complete") return false;
  const sub = session.subscription;
  if (sub && typeof sub === "object") return LIVE_SUBSCRIPTION.has(sub.status);
  // Not expanded or not a subscription checkout: nothing more to check.
  return true;
}

/** Server-side paid check. Fake localStorage flags never count. */
export async function resolvePaidAccess(input: {
  clientRef?: unknown;
  sessionId?: unknown;
  /** The incoming request, so a developer unlock cookie counts as the plan. */
  req?: Request;
}): Promise<PaidAccess> {
  if (hasDevAccess(input.req)) return { paid: true, plan: "monthly" };

  const clientRef = normalizeClientRef(input.clientRef);
  const sessionId =
    typeof input.sessionId === "string" ? input.sessionId.trim().slice(0, 200) : "";

  if (!stripeConfigured() || !clientRef || !sessionId) {
    return { paid: false, plan: null };
  }

  const stripe = getStripe();
  if (!stripe) return { paid: false, plan: null };

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });
    if (!ownsCheckoutSession(session, clientRef) || !paidSession(session)) {
      return { paid: false, plan: null };
    }
    const plan = session.metadata?.plan;
    const known = plan === "weekly" || plan === "monthly" ? plan : null;
    return { paid: known != null, plan: known };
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
