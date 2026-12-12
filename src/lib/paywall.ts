/**
 * firstoffer is free for everyone (liam, 2026-12-12): every card, every email,
 * no account needed. The paid plan, Stripe checkout and the discount code are
 * all still here, switched off. Set NEXT_PUBLIC_PAYWALL=on in Vercel and
 * redeploy to bring the paywall back (it's read at build time on the client).
 */
export const PAYWALL_ON =
  (process.env.NEXT_PUBLIC_PAYWALL || "").trim().toLowerCase() === "on";
