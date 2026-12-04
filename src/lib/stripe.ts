import Stripe from "stripe";

export function stripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_PRICE_WEEKLY &&
      process.env.STRIPE_PRICE_MONTHLY,
  );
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

export type CheckoutPlan = "weekly" | "monthly";

export function priceIdFor(plan: CheckoutPlan): string | null {
  if (plan === "weekly") return process.env.STRIPE_PRICE_WEEKLY || null;
  return process.env.STRIPE_PRICE_MONTHLY || null;
}
