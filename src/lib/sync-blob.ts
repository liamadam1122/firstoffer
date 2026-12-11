/**
 * What follows a signed-in person between devices, and how two copies merge.
 *
 * Synced: profile (with interests and languages), saved jobs and their notes,
 * skipped cards, email drafts, the job snapshots those refer to, and the
 * "forget what it learned" marker. The learned ranking is rebuilt from these.
 * Not synced: the plan (the server checks that), browser ids, daily counters.
 *
 * Pure functions, no browser APIs, so it is easy to test.
 */
import type { Job } from "@/lib/job";
import type { AppState, Profile, TrackedApplication, WantedEmail } from "@/lib/types";

export const SYNC_VERSION = 1;
/** The server refuses anything bigger. Photos are the biggest part. */
export const SYNC_MAX_BYTES = 600_000;
const MAX_SKIPPED = 1500;

export type SyncBlob = {
  v: 1;
  profile: Profile | null;
  applications: TrackedApplication[];
  skippedIds: string[];
  wanted: WantedEmail[];
  jobCatalog: Record<string, Job>;
  tasteFrom?: string;
  tasteSkipsFrom?: number;
};

export function toSyncBlob(state: AppState): SyncBlob {
  const skippedIds = state.skippedIds.slice(-MAX_SKIPPED);
  const used = new Set<string>([
    ...state.applications.map((app) => app.jobId),
    ...state.wanted.map((item) => item.jobId),
    ...skippedIds,
  ]);
  const jobCatalog: Record<string, Job> = {};
  for (const id of used) {
    const job = state.jobCatalog[id];
    if (job) jobCatalog[id] = job;
  }
  return {
    v: SYNC_VERSION,
    profile: state.profile,
    applications: state.applications,
    skippedIds,
    wanted: state.wanted,
    jobCatalog,
    tasteFrom: state.tasteFrom,
    tasteSkipsFrom: state.tasteSkipsFrom,
  };
}

/** A blob from the server, checked for shape. Field contents are cleaned by the store. */
export function readSyncBlob(value: unknown): SyncBlob | null {
  if (!value || typeof value !== "object") return null;
  const blob = value as Partial<SyncBlob>;
  if (blob.v !== SYNC_VERSION) return null;
  return {
    v: SYNC_VERSION,
    profile: blob.profile && typeof blob.profile === "object" ? blob.profile : null,
    applications: Array.isArray(blob.applications) ? blob.applications : [],
    skippedIds: Array.isArray(blob.skippedIds)
      ? blob.skippedIds.filter((id): id is string => typeof id === "string")
      : [],
    wanted: Array.isArray(blob.wanted) ? blob.wanted : [],
    jobCatalog:
      blob.jobCatalog && typeof blob.jobCatalog === "object" && !Array.isArray(blob.jobCatalog)
        ? blob.jobCatalog
        : {},
    tasteFrom: typeof blob.tasteFrom === "string" ? blob.tasteFrom : undefined,
    tasteSkipsFrom: typeof blob.tasteSkipsFrom === "number" ? blob.tasteSkipsFrom : undefined,
  };
}

const STATUS_RANK: Record<string, number> = {
  ready: 0,
  submitted: 1,
  interview: 2,
  offer: 3,
  closed: 4,
};

function stamp(value: string | undefined): string {
  return typeof value === "string" ? value : "";
}

/**
 * Two copies into one. Nothing is lost: saves, skips and drafts are unions.
 * The newer profile wins as a whole. For a job saved on both, the one that got
 * further (sent, interview…) wins; for a draft, a sent one beats an unsent one.
 */
export function mergeSync(local: SyncBlob, remote: SyncBlob): SyncBlob {
  const profile =
    !remote.profile
      ? local.profile
      : !local.profile
        ? remote.profile
        : stamp(remote.profile.updatedAt) > stamp(local.profile.updatedAt)
          ? remote.profile
          : local.profile;

  const apps = new Map<string, TrackedApplication>();
  for (const app of [...remote.applications, ...local.applications]) {
    const prior = apps.get(app.jobId);
    if (!prior) {
      apps.set(app.jobId, app);
      continue;
    }
    const further = (STATUS_RANK[app.status] ?? 0) > (STATUS_RANK[prior.status] ?? 0);
    const same = (STATUS_RANK[app.status] ?? 0) === (STATUS_RANK[prior.status] ?? 0);
    // Same progress: keep local (it comes second), it's what's on screen.
    if (further || same) apps.set(app.jobId, { ...app, notes: app.notes ?? prior.notes });
  }
  const applications = [...apps.values()].sort((a, b) =>
    stamp(b.swipedAt).localeCompare(stamp(a.swipedAt)),
  );
  const savedIds = new Set(applications.map((app) => app.jobId));

  const skippedSeen = new Set<string>();
  const skippedIds: string[] = [];
  for (const id of [...remote.skippedIds, ...local.skippedIds]) {
    if (skippedSeen.has(id) || savedIds.has(id)) continue;
    skippedSeen.add(id);
    skippedIds.push(id);
  }

  const drafts = new Map<string, WantedEmail>();
  for (const item of [...remote.wanted, ...local.wanted]) {
    const prior = drafts.get(item.jobId);
    if (prior && prior.sentAt && !item.sentAt) continue;
    drafts.set(item.jobId, item);
  }

  const tasteFrom =
    stamp(remote.tasteFrom) > stamp(local.tasteFrom) ? remote.tasteFrom : local.tasteFrom;

  return {
    v: SYNC_VERSION,
    profile,
    applications,
    skippedIds: skippedIds.slice(-MAX_SKIPPED),
    wanted: [...drafts.values()],
    jobCatalog: { ...remote.jobCatalog, ...local.jobCatalog },
    tasteFrom,
    tasteSkipsFrom: Math.max(remote.tasteSkipsFrom ?? 0, local.tasteSkipsFrom ?? 0) || undefined,
  };
}

/** Stable text for "did anything change?" checks. */
export function syncFingerprint(blob: SyncBlob): string {
  return JSON.stringify(blob);
}
