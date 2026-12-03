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

export type AppState = {
  profile: Profile | null;
  skippedIds: string[];
  applications: TrackedApplication[];
  freeRightSwipesUsed: number;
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
