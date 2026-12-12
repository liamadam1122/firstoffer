import type Stripe from "stripe";
import { sessionUser } from "@/lib/auth/session";
import { LIVE_SUBSCRIPTION, accountPlan } from "@/lib/billing-account";
import { hasDevAccess } from "@/lib/dev-access";
import { PAYWALL_ON } from "@/lib/paywall";
import { getStripe, stripeConfigured } from "@/lib/stripe";

export type PaidAccess = {
  paid: boolean;
  plan: "weekly" | "monthly" | null;
  /** Unix seconds when a canceled plan stops; null while it renews. */
  endsAt?: number | null;
};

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

/**
 * Server-side paid check. Only two things count: the signed discount-code
 * cookie, or a signed-in account whose Stripe subscription is live.
 * Anything the browser claims about itself never does.
 */
export async function resolvePaidAccess(input: { req?: Request; fresh?: boolean }): Promise<PaidAccess> {
  if (hasDevAccess(input.req)) return { paid: true, plan: "monthly" };

  const user = sessionUser(input.req);
  if (!user || !stripeConfigured()) return { paid: false, plan: null };
  const stripe = getStripe();
  if (!stripe) return { paid: false, plan: null };

  try {
    const plan = await accountPlan(stripe, user, { fresh: input.fresh });
    return { paid: plan.paid, plan: plan.paid ? plan.plan : null, endsAt: plan.paid ? plan.endsAt : null };
  } catch {
    // Fail closed: if Stripe can't answer, nothing unlocks.
    return { paid: false, plan: null };
  }
}

/**
 * What this request may see. With the paywall off (the default) that's
 * everything, for everyone. With it on, only a live plan or the discount code.
 * Use resolvePaidAccess directly only to ask "does this person really pay?".
 */
export async function resolveAccess(input: { req?: Request; fresh?: boolean }): Promise<PaidAccess> {
  if (!PAYWALL_ON) return { paid: true, plan: null };
  return resolvePaidAccess(input);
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
