/**
 * firstoffer is paid-only. Without a plan you get a 3-card preview from the
 * edge of your distance and a count of the rest, never the full deck.
 */

/** Cards an unpaid browser can open. Paid-only app: none beyond the preview. */
export const FREE_BROWSE_CARDS = 0;
/**
 * Free preview: real cards, taken from the far edge of their travel distance.
 * The close, convenient ones stay behind the plan. Never more than half the deck.
 */
export const FREE_PREVIEW_CARDS = 3;

export function previewCount(total: number): number {
  return Math.max(0, Math.min(FREE_PREVIEW_CARDS, Math.floor(total / 2)));
}
/** Doc unlocks (right-swipes that generate checklist/docs) per day on free. */
export const FREE_DAILY_UNLOCKS = 3;
/** Tracker rows visible before paywall on free. */
export const FREE_TRACKER_VISIBLE = 3;
/** Nearby cards shown in the clear preview on free (rest blurred). */
export const FREE_NEARBY_PREVIEW = 0;
export const FREE_NEARBY_RADIUS_KM = 25;
export const PAID_NEARBY_RADIUS_KM = 120;

export type PlanId = "free" | "weekly" | "monthly";

export type Entitlements = {
  plan: PlanId;
  active: boolean;
  dailyUnlocks: number;
  browseCards: number;
  trackerVisible: number;
  nearbyPreview: number;
  nearbyRadiusKm: number;
  nearbyUnlocked: boolean;
  fullTracker: boolean;
};

export function entitlementsFor(
  plan: PlanId | null | undefined,
  active: boolean,
): Entitlements {
  if (active && (plan === "weekly" || plan === "monthly")) {
    return {
      plan,
      active: true,
      dailyUnlocks: 999,
      browseCards: 9999,
      trackerVisible: 9999,
      nearbyPreview: 9999,
      nearbyRadiusKm: PAID_NEARBY_RADIUS_KM,
      nearbyUnlocked: true,
      fullTracker: true,
    };
  }
  return {
    plan: "free",
    active: false,
    dailyUnlocks: FREE_DAILY_UNLOCKS,
    browseCards: FREE_BROWSE_CARDS,
    trackerVisible: FREE_TRACKER_VISIBLE,
    nearbyPreview: FREE_NEARBY_PREVIEW,
    nearbyRadiusKm: FREE_NEARBY_RADIUS_KM,
    nearbyUnlocked: false,
    fullTracker: false,
  };
}

/**
 * The currency of the Stripe Price (NEXT_PUBLIC_PLAN_CURRENCY: "eur" default,
 * or "usd"). Checkout refuses a Price in any other currency, so what the app
 * shows and what Stripe charges can't drift apart.
 */
export const PLAN_CURRENCY: "eur" | "usd" =
  (process.env.NEXT_PUBLIC_PLAN_CURRENCY || "").trim().toLowerCase() === "usd" ? "usd" : "eur";

const SYMBOL = PLAN_CURRENCY === "usd" ? "$" : "€";

/** The one plan the app sells. Must match PLAN_CENTS.monthly in lib/stripe. */
export const PLAN_PRICE_LABEL = `${SYMBOL}5`;

export const PLAN_COPY = {
  weekly: {
    label: "Weekly",
    blurb: "Every job near you for 7 days",
    amountLabel: `${SYMBOL}4 / week`,
    outcome: "every job near you this week, and your whole saved list",
  },
  monthly: {
    label: "Monthly",
    blurb: "Every job near you. Cancel anytime.",
    amountLabel: `${PLAN_PRICE_LABEL} / month`,
    outcome: "every job near you, and your whole saved list",
  },
} as const;
