import {
  HOUR_OPTIONS,
  LANE_OPTIONS,
  MINUTE_OPTIONS,
  type HoursWanted,
  type Lane,
} from "@/lib/types";

const ONBOARDING_KEY = "firstoffer-onboarding-draft";
const RESUME_KEY = "firstoffer-resume-draft";

const LANES = new Set<Lane>(LANE_OPTIONS.map((opt) => opt.id));
const HOURS = new Set<HoursWanted>(HOUR_OPTIONS.map((opt) => opt.id));
const MINUTES = new Set<number>(MINUTE_OPTIONS);

export type OnboardingDraft = {
  likes: Lane[];
  willDo: Lane[];
  hoursWanted: HoursWanted;
  maxMinutes: (typeof MINUTE_OPTIONS)[number];
  city: string;
  geo: { lat: number; lng: number; label?: string } | null;
};

function lanes(value: unknown): Lane[] {
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is Lane => typeof id === "string" && LANES.has(id as Lane));
}

export function readOnboardingDraft(): OnboardingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    const hoursWanted =
      typeof parsed.hoursWanted === "string" && HOURS.has(parsed.hoursWanted)
        ? parsed.hoursWanted
        : "few";
    const maxMinutes =
      typeof parsed.maxMinutes === "number" && MINUTES.has(parsed.maxMinutes)
        ? (parsed.maxMinutes as OnboardingDraft["maxMinutes"])
        : 15;
    const geo =
      parsed.geo &&
      typeof parsed.geo === "object" &&
      Number.isFinite(parsed.geo.lat) &&
      Number.isFinite(parsed.geo.lng)
        ? {
            lat: parsed.geo.lat,
            lng: parsed.geo.lng,
            label: typeof parsed.geo.label === "string" ? parsed.geo.label : undefined,
          }
        : null;
    return {
      likes: lanes(parsed.likes),
      willDo: lanes(parsed.willDo),
      hoursWanted,
      maxMinutes,
      city: typeof parsed.city === "string" ? parsed.city : "",
      geo,
    };
  } catch {
    return null;
  }
}

export function writeOnboardingDraft(draft: OnboardingDraft) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify(draft));
  } catch {
    // A failed write leaves the previous draft in place.
  }
}

export function clearOnboardingDraft() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ONBOARDING_KEY);
}

export function readResumeDraft(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(RESUME_KEY);
}

export function writeResumeDraft(text: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RESUME_KEY, text);
  } catch {
    // A cut-off write does not replace the previous draft.
  }
}

export function clearResumeDraft() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(RESUME_KEY);
}
