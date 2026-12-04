/** Felt-value entitlements — free hooks you, paid buys the useful bits. */

/** How many role cards free users can browse before the stack nudges upgrade. */
export const FREE_BROWSE_CARDS = 6;
/** Doc unlocks (right-swipes that generate checklist/docs) per day on free. */
export const FREE_DAILY_UNLOCKS = 3;
/** Tracker rows visible before paywall on free. */
export const FREE_TRACKER_VISIBLE = 3;
/** Nearby cards shown in the clear preview on free (rest blurred). */
export const FREE_NEARBY_PREVIEW = 2;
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

export const PLAN_COPY = {
  weekly: {
    label: "weekly",
    blurb: "broke this week? unlock nearby + more applies for 7 days",
    amountLabel: "$4 / week",
    outcome: "scan help near you + unlock more docs this week",
  },
  monthly: {
    label: "monthly",
    blurb: "same stuff, cheaper if you’re in it for a bit",
    amountLabel: "$12 / month",
    outcome: "nearby scan + unlocks + full tracker all month",
  },
} as const;
