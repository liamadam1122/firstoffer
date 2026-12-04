import type { Job } from "@/lib/job";

export type Interest =
  | "engineering"
  | "product"
  | "design"
  | "marketing"
  | "data"
  | "business"
  | "ai"
  | "ops";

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
  resumeText: string;
  createdAt: string;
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

export type BillingState = {
  plan: "free" | "weekly" | "monthly";
  active: boolean;
  sessionId?: string;
  updatedAt?: string;
};

export type AppState = {
  profile: Profile | null;
  skippedIds: string[];
  applications: TrackedApplication[];
  freeRightSwipesUsed: number;
  /** Snapshot of jobs the user interacted with (survives live-feed churn). */
  jobCatalog: Record<string, Job>;
  billing: BillingState;
  unlockDay: string;
  unlocksToday: number;
  clientRef: string;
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

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  ready: "Ready to apply",
  submitted: "Submitted",
  interview: "Interview",
  offer: "Offer",
  closed: "Closed",
};
