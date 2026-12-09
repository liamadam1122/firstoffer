import Stripe from "stripe";

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_MONTHLY);
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key, {
    apiVersion: "2026-11-18.endive",
  });
}

export function appBaseUrl(req?: Request): string {
  const fromEnv = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (req) {
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const proto = req.headers.get("x-forwarded-proto") || "http";
    if (host) return `${proto}://${host}`;
  }
  return "http://127.0.0.1:3000";
}

/** Monthly is the sold plan (€5). Weekly kept for older sessions only. */
export type CheckoutPlan = "weekly" | "monthly";

/** Amounts are cents. Monthly is €5.00 EUR. */
export const PLAN_CENTS = { weekly: 400, monthly: 500 } as const;
export const PLAN_CURRENCY = "eur" as const;

export function isCheckoutPlan(plan: unknown): plan is CheckoutPlan {
  return plan === "weekly" || plan === "monthly";
}

export function priceIdFor(plan: CheckoutPlan): string | null {
  if (plan === "weekly") return process.env.STRIPE_PRICE_WEEKLY || null;
  return process.env.STRIPE_PRICE_MONTHLY || null;
}

/** Reject zero, negative, and anything other than the fixed plan price. */
export function amountAllowed(plan: CheckoutPlan, amount: unknown): boolean {
  if (amount === undefined || amount === null) return true;
  const n =
    typeof amount === "number"
      ? amount
      : typeof amount === "string" && amount.trim() !== ""
        ? Number(amount)
        : NaN;
  if (!Number.isFinite(n) || n <= 0 || n > 5000) return false;
  return n === PLAN_CENTS[plan];
}

export function quantityAllowed(quantity: unknown): boolean {
  if (quantity === undefined || quantity === null) return true;
  return Number(quantity) === 1;
}
