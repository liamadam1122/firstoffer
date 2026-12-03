"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type {
  AppState,
  ApplicationStatus,
  Profile,
  TailoredDocs,
  TrackedApplication,
} from "./types";

const STORAGE_KEY = "firstoffer-state-v1";

const EMPTY_STATE: AppState = {
  profile: null,
  skippedIds: [],
  applications: [],
  freeRightSwipesUsed: 0,
};

let memoryState: AppState = EMPTY_STATE;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function readFromStorage(): AppState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as AppState;
    return {
      ...EMPTY_STATE,
      ...parsed,
      applications: parsed.applications ?? [],
      skippedIds: parsed.skippedIds ?? [],
    };
  } catch {
    return EMPTY_STATE;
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

export function skipJob(jobId: string) {
  const current = getSnapshot();
  if (current.skippedIds.includes(jobId)) return;
  persist({
    ...current,
    skippedIds: [...current.skippedIds, jobId],
  });
}

export function rightSwipeJob(jobId: string, docs: TailoredDocs) {
  const current = getSnapshot();
  if (current.applications.some((app) => app.jobId === jobId)) return;

  const application: TrackedApplication = {
    jobId,
    status: "ready",
    swipedAt: new Date().toISOString(),
    docs,
  };

  persist({
    ...current,
    skippedIds: current.skippedIds.filter((id) => id !== jobId),
    applications: [application, ...current.applications],
    freeRightSwipesUsed: current.freeRightSwipesUsed + 1,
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

export function resetAppState() {
  persist(EMPTY_STATE);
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
  };
}
