import Stripe from "stripe";

/**
 * Payments are on once the key and the monthly Price exist. The weekly Price
 * is legacy and optional: requiring it used to switch checkout off for anyone
 * who only set up the plan we actually sell.
 */
export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_MONTHLY);
}

/**
 * How Checkout handles tax (STRIPE_TAX_MODE):
 * - "managed": Stripe Managed Payments. Stripe is the merchant of record and
 *   collects, files and pays VAT/sales tax in 80+ countries. Needs approval in
 *   the Dashboard (Settings > Managed Payments) and an eligible product tax code.
 * - "automatic": Stripe Tax. You are the seller; Stripe calculates tax only where
 *   you added a registration (Dashboard > Tax > Registrations).
 * - anything else: no tax handling (test mode, or before either is set up).
 */
export type TaxMode = "managed" | "automatic" | "off";

export function taxMode(): TaxMode {
  const raw = (process.env.STRIPE_TAX_MODE || "").trim().toLowerCase();
  if (raw === "managed") return "managed";
  if (raw === "automatic") return "automatic";
  return "off";
}

/**
 * Tags our Checkout Sessions so they can be compared in the Dashboard.
 * Fixed value: one checkout flow, one label.
 */
export const CHECKOUT_INTEGRATION_ID = "firstoffer_paywall_qkvtrmzd";

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  // Test hook: point at a local fake Stripe (like OVERPASS_URL). Never set on Vercel.
  const base = process.env.STRIPE_API_BASE && !process.env.VERCEL ? new URL(process.env.STRIPE_API_BASE) : null;
  return new Stripe(key, {
    apiVersion: "2026-11-18.endive",
    ...(base
      ? {
          host: base.hostname,
          port: Number(base.port) || (base.protocol === "https:" ? 443 : 80),
          protocol: base.protocol === "https:" ? ("https" as const) : ("http" as const),
        }
      : {}),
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

export type CheckoutPlan = "weekly" | "monthly";

/**
 * Monthly is the plan we sell: 5.00 in PLAN_CURRENCY. Weekly stays 4.00 only so
 * anyone already on it keeps working; the app no longer offers it.
 * Amounts are in cents.
 */
export const PLAN_CENTS = { weekly: 400, monthly: 500 } as const;

export { PLAN_CURRENCY } from "@/lib/entitlements";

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
  if (!Number.isFinite(n) || n <= 0 || n > 2000) return false;
  return n === PLAN_CENTS[plan];
}

/** The Stripe Price must be exactly the plan amount, in the currency the app shows. */
export function priceMatches(
  plan: CheckoutPlan,
  price: { unit_amount: number | null; currency: string; recurring?: { interval: string } | null },
  currency: string,
): boolean {
  if (price.unit_amount !== PLAN_CENTS[plan]) return false;
  if (price.currency.toLowerCase() !== currency) return false;
  const interval = plan === "weekly" ? "week" : "month";
  return !price.recurring || price.recurring.interval === interval;
}

export function quantityAllowed(quantity: unknown): boolean {
  if (quantity === undefined || quantity === null) return true;
  return Number(quantity) === 1;
}
