import type { Profile } from "@/lib/types";

/**
 * Name and email come from the account and never change here. Hobbies and
 * experience drive the job ranking, so people can update them, but at most
 * once a week: enough to fix a profile, not enough to keep gaming it.
 */
export const HOBBY_COOLDOWN_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/** When hobbies/experience can next change, or null if they can change now. */
export function nextHobbyChange(profile: Profile | null | undefined, nowMs = Date.now()): Date | null {
  const at = profile?.hobbiesChangedAt ? Date.parse(profile.hobbiesChangedAt) : NaN;
  if (!Number.isFinite(at)) return null;
  const next = at + HOBBY_COOLDOWN_DAYS * DAY_MS;
  return next > nowMs ? new Date(next) : null;
}

export function formatDay(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}
