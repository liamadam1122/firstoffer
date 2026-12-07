"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Job } from "@/lib/job";
import type {
  AppState,
  ApplicationStatus,
  BillingState,
  Profile,
  TailoredDocs,
  TrackedApplication,
  WantedEmail,
} from "./types";

const STORAGE_KEY = "firstoffer-state-v2";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function newClientRef() {
  return `fo_${Math.random().toString(36).slice(2, 10)}`;
}

const EMPTY_STATE: AppState = {
  profile: null,
  skippedIds: [],
  applications: [],
  freeRightSwipesUsed: 0,
  jobCatalog: {},
  wanted: [],
  billing: { plan: "free", active: false },
  unlockDay: todayKey(),
  unlocksToday: 0,
  clientRef: "",
};

let memoryState: AppState = EMPTY_STATE;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function normalize(parsed: Partial<AppState>): AppState {
  const day = todayKey();
  const unlockDay = parsed.unlockDay || day;
  return {
    ...EMPTY_STATE,
    ...parsed,
    applications: parsed.applications ?? [],
    skippedIds: parsed.skippedIds ?? [],
    jobCatalog: parsed.jobCatalog ?? {},
    wanted: Array.isArray(parsed.wanted) ? parsed.wanted : [],
    billing: parsed.billing ?? { plan: "free", active: false },
    unlockDay,
    unlocksToday: unlockDay === day ? parsed.unlocksToday ?? 0 : 0,
    clientRef: parsed.clientRef || newClientRef(),
  };
}

function readFromStorage(): AppState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // one-time migrate from v1 if present
      const legacy = window.localStorage.getItem("firstoffer-state-v1");
      if (legacy) {
        const parsed = JSON.parse(legacy) as Partial<AppState>;
        return normalize(parsed);
      }
      return normalize({ clientRef: newClientRef() });
    }
    return normalize(JSON.parse(raw) as Partial<AppState>);
  } catch {
    return normalize({ clientRef: newClientRef() });
  }
}

function persist(next: AppState) {
  memoryState = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  emit();
}

function ensureHydrated() {
  if (hydrated || typeof window === "undefined") return;
  memoryState = readFromStorage();
  hydrated = true;
}

function getSnapshot(): AppState {
  ensureHydrated();
  return memoryState;
}

function getServerSnapshot(): AppState {
  return EMPTY_STATE;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useHasHydrated() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    ensureHydrated();
    setReady(true);
  }, []);
  return ready;
}

export function setProfile(profile: Profile) {
  const current = getSnapshot();
  persist({ ...current, profile });
}

export function updateResume(resumeText: string) {
  const current = getSnapshot();
  if (!current.profile) return;
  persist({
    ...current,
    profile: { ...current.profile, resumeText },
  });
}

export function setGeo(geo: NonNullable<Profile["geo"]>) {
  const current = getSnapshot();
  if (!current.profile) return;
  persist({
    ...current,
    profile: { ...current.profile, geo },
  });
}

export function rememberJobs(jobs: Job[]) {
  const current = getSnapshot();
  const jobCatalog = { ...current.jobCatalog };
  for (const job of jobs) jobCatalog[job.id] = job;
  persist({ ...current, jobCatalog });
}

export function getCachedJob(jobId: string): Job | undefined {
  return getSnapshot().jobCatalog[jobId];
}

export function skipJob(jobId: string, job?: Job) {
  const current = getSnapshot();
  if (current.skippedIds.includes(jobId)) return;
  const jobCatalog = { ...current.jobCatalog };
  if (job) jobCatalog[job.id] = job;
  persist({
    ...current,
    skippedIds: [...current.skippedIds, jobId],
    jobCatalog,
  });
}

export function rightSwipeJob(jobId: string, docs: TailoredDocs, job?: Job) {
  const current = getSnapshot();
  if (current.applications.some((app) => app.jobId === jobId)) return;

  const day = todayKey();
  const unlocksToday =
    current.unlockDay === day ? current.unlocksToday + 1 : 1;

  const application: TrackedApplication = {
    jobId,
    status: "ready",
    swipedAt: new Date().toISOString(),
    docs,
  };

  const jobCatalog = { ...current.jobCatalog };
  if (job) jobCatalog[job.id] = job;

  persist({
    ...current,
    skippedIds: current.skippedIds.filter((id) => id !== jobId),
    applications: [application, ...current.applications],
    freeRightSwipesUsed: current.freeRightSwipesUsed + 1,
    unlockDay: day,
    unlocksToday,
    jobCatalog,
  });
}

export function saveWantedEmail(entry: WantedEmail, job?: Job) {
  const current = getSnapshot();
  const jobCatalog = { ...current.jobCatalog };
  if (job) jobCatalog[job.id] = job;
  persist({
    ...current,
    wanted: [
      entry,
      ...current.wanted.filter((item) => item.jobId !== entry.jobId),
    ],
    jobCatalog,
  });
}

export function updateApplicationStatus(
  jobId: string,
  status: ApplicationStatus,
) {
  const current = getSnapshot();
  persist({
    ...current,
    applications: current.applications.map((app) =>
      app.jobId === jobId ? { ...app, status } : app,
    ),
  });
}

export function updateApplicationDocs(jobId: string, docs: TailoredDocs) {
  const current = getSnapshot();
  persist({
    ...current,
    applications: current.applications.map((app) =>
      app.jobId === jobId ? { ...app, docs } : app,
    ),
  });
}

export function setBilling(billing: BillingState) {
  const current = getSnapshot();
  persist({
    ...current,
    billing: { ...billing, updatedAt: new Date().toISOString() },
  });
}

export function resetAppState() {
  persist({
    ...EMPTY_STATE,
    clientRef: newClientRef(),
    unlockDay: todayKey(),
  });
}

export function useAppActions() {
  return {
    setProfile: useCallback(setProfile, []),
    updateResume: useCallback(updateResume, []),
    skipJob: useCallback(skipJob, []),
    rightSwipeJob: useCallback(rightSwipeJob, []),
    updateApplicationStatus: useCallback(updateApplicationStatus, []),
    updateApplicationDocs: useCallback(updateApplicationDocs, []),
    resetAppState: useCallback(resetAppState, []),
    setBilling: useCallback(setBilling, []),
    setGeo: useCallback(setGeo, []),
  };
}
