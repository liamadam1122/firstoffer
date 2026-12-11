import type Stripe from "stripe";
import type { SessionUser } from "@/lib/auth/session";

/**
 * The plan belongs to the account, not the browser. A Stripe customer is
 * tagged with the Firebase uid and carries the account's confirmed email, so
 * we can find it without a database: list customers by email (consistent,
 * unlike Stripe search) and keep only the one tagged with this uid.
 */

export const UID_KEY = "firebase_uid";

/** Subscription states that still get access. past_due keeps it while Stripe retries the card. */
export const LIVE_SUBSCRIPTION = new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"]);

export type AccountPlan = {
  paid: boolean;
  plan: "weekly" | "monthly" | null;
  customerId: string | null;
  subscription: Stripe.Subscription | null;
  /** Unix seconds when a canceled plan stops; null while it renews. */
  endsAt: number | null;
};

const NONE: AccountPlan = { paid: false, plan: null, customerId: null, subscription: null, endsAt: null };

/** When a plan that was canceled (but is still paid up) stops. */
export function planEndsAt(sub: Stripe.Subscription): number | null {
  if (sub.cancel_at) return sub.cancel_at;
  if (!sub.cancel_at_period_end) return null;
  const ends = sub.items?.data?.map((i) => i.current_period_end).filter((n) => typeof n === "number") ?? [];
  return ends.length ? Math.max(...ends) : null;
}

export async function findCustomer(stripe: Stripe, user: SessionUser): Promise<Stripe.Customer | null> {
  const listed = await stripe.customers.list({ email: user.email, limit: 100 });
  return listed.data.find((c) => !c.deleted && c.metadata?.[UID_KEY] === user.uid) ?? null;
}

export async function ensureCustomer(stripe: Stripe, user: SessionUser): Promise<Stripe.Customer> {
  const found = await findCustomer(stripe, user);
  if (found) return found;
  return stripe.customers.create(
    {
      email: user.email,
      name: user.name ?? undefined,
      metadata: { [UID_KEY]: user.uid },
    },
    // Two taps on "Unlock" at once still make one customer.
    { idempotencyKey: `fo-customer-${user.uid}` },
  );
}

function planOf(sub: Stripe.Subscription): "weekly" | "monthly" {
  return sub.metadata?.plan === "weekly" ? "weekly" : "monthly";
}

export async function liveSubscription(stripe: Stripe, customerId: string): Promise<Stripe.Subscription | null> {
  const subs = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 20 });
  return subs.data.find((s) => LIVE_SUBSCRIPTION.has(s.status)) ?? null;
}

/* Short per-instance cache: the deck asks on every load and Stripe is slow. */
const cache = new Map<string, { at: number; value: AccountPlan }>();
const CACHE_MS = 30_000;

export function forgetAccountPlan(uid: string) {
  cache.delete(uid);
}

export async function accountPlan(
  stripe: Stripe,
  user: SessionUser,
  { fresh = false }: { fresh?: boolean } = {},
): Promise<AccountPlan> {
  const hit = cache.get(user.uid);
  if (!fresh && hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const customer = await findCustomer(stripe, user);
  let value: AccountPlan = NONE;
  if (customer) {
    const sub = await liveSubscription(stripe, customer.id);
    value = sub
      ? { paid: true, plan: planOf(sub), customerId: customer.id, subscription: sub, endsAt: planEndsAt(sub) }
      : { ...NONE, customerId: customer.id };
  }
  cache.set(user.uid, { at: Date.now(), value });
  if (cache.size > 5000) cache.delete(cache.keys().next().value as string);
  return value;
}
