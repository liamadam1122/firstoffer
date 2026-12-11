import { isFacet, isLang, type Facet, type Lang } from "@/lib/taste";
const ONBOARDING_KEY = "firstoffer-onboarding-draft";
const RESUME_KEY = "firstoffer-resume-draft";

export type OnboardingDraft = {
  step: number;
  name: string;
  email?: string;
  phone?: string;
  photo: string;
  hobbies: string;
  into?: Facet[];
  languages?: Lang[];
  done: string;
  howFar: string;
  unit: "mi" | "km" | "";
  city: string;
  geo: { lat: number; lng: number; label?: string } | null;
};

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function readOnboardingDraft(): OnboardingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft>;
    if (typeof parsed.step !== "number" && typeof parsed.name !== "string") return null;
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
    const step =
      typeof parsed.step === "number" && Number.isFinite(parsed.step)
        ? Math.min(5, Math.max(0, Math.round(parsed.step)))
        : 0;
    return {
      step,
      name: text(parsed.name, 80),
      email: text(parsed.email, 120),
      phone: text(parsed.phone, 40),
      photo: text(parsed.photo, 200_000),
      hobbies: text(parsed.hobbies, 500),
      into: Array.isArray(parsed.into) ? parsed.into.filter(isFacet) : [],
      languages: Array.isArray(parsed.languages) ? parsed.languages.filter(isLang) : [],
      done: text(parsed.done, 4000),
      howFar: text(parsed.howFar, 40),
      unit: parsed.unit === "mi" || parsed.unit === "km" ? parsed.unit : "",
      city: text(parsed.city, 80),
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
