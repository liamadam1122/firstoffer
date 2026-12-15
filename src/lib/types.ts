import type { Channel } from "@/lib/contact";
import type { Job } from "@/lib/job";
import type { Facet, Lang } from "@/lib/taste";

export type Interest =
  | "engineering"
  | "product"
  | "design"
  | "marketing"
  | "data"
  | "business"
  | "ai"
  | "ops";

export type Lane =
  | "food"
  | "bikes"
  | "shops"
  | "design"
  | "code"
  | "numbers"
  | "people"
  | "outdoors";

export type HoursWanted = "few" | "shifts" | "part";

export const LANE_OPTIONS: { id: Lane; label: string }[] = [
  { id: "food", label: "food" },
  { id: "bikes", label: "bikes" },
  { id: "shops", label: "shops" },
  { id: "design", label: "design" },
  { id: "code", label: "code" },
  { id: "numbers", label: "numbers" },
  { id: "people", label: "people" },
  { id: "outdoors", label: "outdoors" },
];

export const HOUR_OPTIONS: { id: HoursWanted; label: string }[] = [
  { id: "few", label: "a few hours" },
  { id: "shifts", label: "a couple shifts" },
  { id: "part", label: "part of the week" },
];

export type WorkStyle = "remote" | "hybrid" | "onsite" | "any";

export type ApplicationStatus =
  | "ready"
  | "submitted"
  | "interview"
  | "offer"
  | "closed";

export type Profile = {
  name: string;
  locationPref: string;
  workStyle: WorkStyle;
  interests: Interest[];
  /** What they like doing. */
  likes?: Lane[];
  /** What they'll actually do. */
  willDo?: Lane[];
  /** How much work they want. */
  hoursWanted?: HoursWanted;
  /** How far they'll go. They pick the number and the unit. */
  maxDistance?: number;
  distanceUnit?: "mi" | "km";
  /** Hobbies they said relate to the job. */
  hobbies?: string;
  /** Kinds of work they picked as "I'm into". Ranks the deck for subscribers. */
  into?: Facet[];
  /** Languages they speak. Postings that ask for one of these rank higher. */
  languages?: Lang[];
  /** Last time they changed any of this, for syncing between devices. */
  updatedAt?: string;
  /** Small data URL. Absent when they skipped the photo. */
  photo?: string;
  /** Their email, kept after the first time they type it. */
  email?: string;
  /** Phone from a prior note, reused on later letters. */
  phone?: string;
  /** Hours from a prior note, reused on later letters. */
  availability?: string;
  resumeText: string;
  createdAt: string;
  /** Last time hobbies or experience changed after signup (ISO). Edits are limited to once a week. */
  hobbiesChangedAt?: string;
  /** Browser geolocation when the user shares it */
  geo?: {
    lat: number;
    lng: number;
    label?: string;
    updatedAt: string;
  };
};

export type TailoredDocs = {
  resume: string;
  coverLetter: string;
  checklist: string[];
  generatedAt: string;
};

export type TrackedApplication = {
  jobId: string;
  status: ApplicationStatus;
  swipedAt: string;
  docs: TailoredDocs;
  notes?: string;
};

export type WantedEmail = {
  jobId: string;
  to: string;
  subject: string;
  body: string;
  /** Page the address was read from. Empty when none was public. */
  foundOn?: string;
  /** Set only after their mail server accepts the letter. */
  sentAt?: string;
  /** How it goes out. Email when absent (older drafts). */
  channel?: Channel;
  /** Their public phone, international form, for WhatsApp or SMS. */
  phone?: string;
  /** The short version for WhatsApp or SMS. */
  message?: string;
};

export type BillingState = {
  plan: "free" | "weekly" | "monthly";
  active: boolean;
  sessionId?: string;
  /** Unlocked with the developer code, not a Stripe plan. */
  dev?: boolean;
  /** Unix seconds when a canceled (still paid-up) plan stops. */
  endsAt?: number;
  updatedAt?: string;
};

export type AppState = {
  profile: Profile | null;
  skippedIds: string[];
  applications: TrackedApplication[];
  freeRightSwipesUsed: number;
  /** Snapshot of jobs the user interacted with (survives live-feed churn). */
  jobCatalog: Record<string, Job>;
  /** Emails they opened with “Want this one?”. Stays in this browser. */
  wanted: WantedEmail[];
  billing: BillingState;
  unlockDay: string;
  unlocksToday: number;
  clientRef: string;
  /**
   * "Forget what the deck learned": saves before this time and the first
   * `tasteSkipsFrom` skips stop counting toward the personal ranking.
   */
  tasteFrom?: string;
  tasteSkipsFrom?: number;
};

export const INTEREST_OPTIONS: { id: Interest; label: string }[] = [
  { id: "engineering", label: "Engineering" },
  { id: "product", label: "Product" },
  { id: "design", label: "Design" },
  { id: "marketing", label: "Marketing" },
  { id: "data", label: "Data / Analytics" },
  { id: "business", label: "Business" },
  { id: "ai", label: "AI / ML" },
  { id: "ops", label: "Ops" },
];

export function profileReady(profile: Profile | null | undefined): boolean {
  if (!profile) return false;
  const city = profile.locationPref?.trim() ?? "";
  const named =
    city.length > 1 && !/^(near me|remote|anywhere)$/i.test(city);
  const pinned = Boolean(profile.geo && Number.isFinite(profile.geo.lat));
  return named || pinned;
}

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  ready: "not sent yet",
  submitted: "sent",
  interview: "interview",
  offer: "offer",
  closed: "closed",
};
