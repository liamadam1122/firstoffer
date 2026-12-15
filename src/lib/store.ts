"use client";

import { useSyncExternalStore } from "react";
import { serverNowISO } from "@/lib/clock";
import type { Job } from "@/lib/job";
import type {
  AppState,
  ApplicationStatus,
  BillingState,
  HoursWanted,
  Interest,
  Lane,
  Profile,
  TailoredDocs,
  TrackedApplication,
  WantedEmail,
  WorkStyle,
} from "./types";
import { isEmail, tidyEmail } from "@/lib/email";
import { hasBlockedLanguage } from "@/lib/language";
import { isFacet, isLang } from "@/lib/taste";
import { toSyncBlob, type SyncBlob } from "@/lib/sync-blob";

const STORAGE_KEY = "firstoffer-state-v2";

const LANES = new Set<Lane>([
  "food",
  "bikes",
  "shops",
  "design",
  "code",
  "numbers",
  "people",
  "outdoors",
]);
const HOURS = new Set<HoursWanted>(["few", "shifts", "part"]);
const INTERESTS = new Set<Interest>([
  "engineering",
  "product",
  "design",
  "marketing",
  "data",
  "business",
  "ai",
  "ops",
]);
const WORK = new Set<WorkStyle>(["remote", "hybrid", "onsite", "any"]);
const STATUSES = new Set<ApplicationStatus>([
  "ready",
  "submitted",
  "interview",
  "offer",
  "closed",
]);

function todayKey() {
  return serverNowISO().slice(0, 10);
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

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function cleanText(value: unknown, max: number): string {
  const text = asString(value).slice(0, max);
  if (hasBlockedLanguage(text)) return "";
  return text;
}

function asPhoto(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  if (!/^data:image\/(?:jpeg|jpg|png|webp);base64,[a-z0-9+/=\r\n]+$/i.test(value)) {
    return undefined;
  }
  if (value.length > 200_000) return undefined;
  return value;
}

function cleanEmail(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const email = tidyEmail(value).slice(0, 120).toLowerCase();
  if (!isEmail(email) || hasBlockedLanguage(email)) return undefined;
  return email;
}

function cleanPhone(value: unknown): string | undefined {
  const text = cleanText(value, 40).trim();
  if (!text || /\[|\]/.test(text)) return undefined;
  const digits = text.replace(/\D/g, "");
  if (digits.length < 7) return undefined;
  return text;
}

function cleanAvailability(value: unknown): string | undefined {
  const text = cleanText(value, 120).trim();
  if (!text || /\[|\]/.test(text)) return undefined;
  return text;
}

function asDistance(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const n = Math.round(value);
  if (n < 1 || n > 100) return undefined;
  return n;
}

function asUnit(value: unknown): "mi" | "km" | undefined {
  if (value === "mi" || value === "km") return value;
  return undefined;
}

export function sanitizeProfile(input: unknown): Profile | null {
  if (!input || typeof input !== "object") return null;
  const profile = input as Partial<Profile>;
  const likes = Array.isArray(profile.likes)
    ? profile.likes.filter((id): id is Lane => typeof id === "string" && LANES.has(id as Lane))
    : undefined;
  const willDo = Array.isArray(profile.willDo)
    ? profile.willDo.filter((id): id is Lane => typeof id === "string" && LANES.has(id as Lane))
    : undefined;
  const interests = Array.isArray(profile.interests)
    ? profile.interests.filter(
        (id): id is Interest => typeof id === "string" && INTERESTS.has(id as Interest),
      )
    : [];
  const hoursWanted =
    typeof profile.hoursWanted === "string" && HOURS.has(profile.hoursWanted)
      ? profile.hoursWanted
      : undefined;
  const distanceUnit = asUnit(profile.distanceUnit);
  const maxDistance = distanceUnit ? asDistance(profile.maxDistance) : undefined;
  let geo: Profile["geo"];
  if (
    profile.geo &&
    typeof profile.geo === "object" &&
    Number.isFinite(profile.geo.lat) &&
    Number.isFinite(profile.geo.lng) &&
    Math.abs(profile.geo.lat) <= 90 &&
    Math.abs(profile.geo.lng) <= 180
  ) {
    geo = {
      lat: profile.geo.lat,
      lng: profile.geo.lng,
      label: typeof profile.geo.label === "string" ? profile.geo.label : undefined,
      updatedAt: asString(profile.geo.updatedAt) || serverNowISO(),
    };
  }
  const workStyle =
    typeof profile.workStyle === "string" && WORK.has(profile.workStyle)
      ? profile.workStyle
      : "any";
  return {
    name: cleanText(profile.name, 80),
    locationPref: cleanText(profile.locationPref, 80),
    workStyle,
    interests,
    likes,
    willDo,
    hoursWanted,
    maxDistance,
    distanceUnit: maxDistance ? distanceUnit : undefined,
    hobbies: cleanText(profile.hobbies, 500),
    into: Array.isArray(profile.into)
      ? [...new Set(profile.into.filter(isFacet))].slice(0, 18)
      : undefined,
    languages: Array.isArray(profile.languages)
      ? [...new Set(profile.languages.filter(isLang))].slice(0, 8)
      : undefined,
    updatedAt: asSentAt(profile.updatedAt),
    photo: asPhoto(profile.photo),
    email: cleanEmail(profile.email),
    phone: cleanPhone(profile.phone),
    availability: cleanAvailability(profile.availability),
    resumeText: cleanText(profile.resumeText, 4000),
    createdAt: asString(profile.createdAt) || serverNowISO(),
    hobbiesChangedAt:
      asString(profile.hobbiesChangedAt) && !Number.isNaN(Date.parse(asString(profile.hobbiesChangedAt)))
        ? asString(profile.hobbiesChangedAt)
        : undefined,
    geo,
  };
}

function sanitizeApps(value: unknown): TrackedApplication[] {
  if (!Array.isArray(value)) return [];
  const apps: TrackedApplication[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const app = item as Partial<TrackedApplication>;
    if (typeof app.jobId !== "string" || !app.jobId) continue;
    const docs = app.docs;
    const checklist = Array.isArray(docs?.checklist)
      ? docs.checklist.filter((line): line is string => typeof line === "string")
      : [];
    apps.push({
      jobId: app.jobId,
      status: STATUSES.has(app.status as ApplicationStatus)
        ? (app.status as ApplicationStatus)
        : "ready",
      swipedAt: asString(app.swipedAt),
      docs: {
        resume: asString(docs?.resume),
        coverLetter: asString(docs?.coverLetter),
        checklist,
        generatedAt: asString(docs?.generatedAt),
      },
      notes: typeof app.notes === "string" ? app.notes : undefined,
    });
  }
  return apps;
}

function asFoundOn(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return undefined;
    return url.toString().slice(0, 500);
  } catch {
    return undefined;
  }
}

function asSentAt(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return undefined;
  return value.slice(0, 40);
}

/** Channel, phone and short message of a draft, kept only when well formed. */
function messageFields(entry: Partial<WantedEmail>): Partial<WantedEmail> {
  const out: Partial<WantedEmail> = {};
  if (entry.channel === "email" || entry.channel === "whatsapp" || entry.channel === "sms") {
    out.channel = entry.channel;
  }
  if (typeof entry.phone === "string" && /^\+[1-9]\d{7,14}$/.test(entry.phone)) {
    out.phone = entry.phone;
  }
  if (typeof entry.message === "string" && entry.message) {
    out.message = entry.message.slice(0, 4000);
  }
  return out;
}

function sanitizeWanted(value: unknown): WantedEmail[] {
  if (!Array.isArray(value)) return [];
  const emails: WantedEmail[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Partial<WantedEmail>;
    if (typeof entry.jobId !== "string" || !entry.jobId) continue;
    emails.push({
      jobId: entry.jobId,
      to: asString(entry.to).slice(0, 200),
      subject: asString(entry.subject).slice(0, 200),
      body: asString(entry.body).slice(0, 8000),
      foundOn: asFoundOn(entry.foundOn),
      sentAt: asSentAt(entry.sentAt),
      ...messageFields(entry),
    });
  }
  return emails;
}

function normalize(parsed: Partial<AppState>): AppState {
  const day = todayKey();
  const unlockDay = typeof parsed.unlockDay === "string" ? parsed.unlockDay : day;
  const billing = parsed.billing;
  const plan =
    billing?.plan === "weekly" || billing?.plan === "monthly" || billing?.plan === "free"
      ? billing.plan
      : "free";
  const active = Boolean(billing?.active) && (plan === "weekly" || plan === "monthly");
  return {
    ...EMPTY_STATE,
    ...parsed,
    profile: sanitizeProfile(parsed.profile),
    applications: sanitizeApps(parsed.applications),
    skippedIds: Array.isArray(parsed.skippedIds)
      ? parsed.skippedIds.filter((id): id is string => typeof id === "string")
      : [],
    jobCatalog:
      parsed.jobCatalog && typeof parsed.jobCatalog === "object" ? parsed.jobCatalog : {},
    wanted: sanitizeWanted(parsed.wanted),
    billing: {
      plan: active ? plan : "free",
      active,
      sessionId: typeof billing?.sessionId === "string" ? billing.sessionId : undefined,
      dev: active && billing?.dev === true ? true : undefined,
      endsAt:
        active && typeof billing?.endsAt === "number" && Number.isFinite(billing.endsAt) ? billing.endsAt : undefined,
      updatedAt: typeof billing?.updatedAt === "string" ? billing.updatedAt : undefined,
    },
    freeRightSwipesUsed:
      typeof parsed.freeRightSwipesUsed === "number" && parsed.freeRightSwipesUsed > 0
        ? parsed.freeRightSwipesUsed
        : 0,
    unlockDay,
    unlocksToday:
      unlockDay === day && typeof parsed.unlocksToday === "number" ? parsed.unlocksToday : 0,
    clientRef: typeof parsed.clientRef === "string" && parsed.clientRef ? parsed.clientRef : newClientRef(),
    tasteFrom: asSentAt(parsed.tasteFrom),
    tasteSkipsFrom:
      typeof parsed.tasteSkipsFrom === "number" && parsed.tasteSkipsFrom > 0
        ? Math.floor(parsed.tasteSkipsFrom)
        : undefined,
  };
}

function readFromStorage(): AppState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacy = window.localStorage.getItem("firstoffer-state-v1");
      if (legacy) return normalize(JSON.parse(legacy) as Partial<AppState>);
      return normalize({ clientRef: newClientRef() });
    }
    return normalize(JSON.parse(raw) as Partial<AppState>);
  } catch {
    return memoryState.clientRef ? memoryState : normalize({ clientRef: newClientRef() });
  }
}

function commit(recipe: (latest: AppState) => AppState): boolean {
  if (typeof window === "undefined") return false;
  ensureHydrated();
  const latest = readFromStorage();
  let next: AppState;
  try {
    next = normalize(recipe(latest));
  } catch {
    return false;
  }
  let serialized: string;
  try {
    serialized = JSON.stringify(next);
    JSON.parse(serialized);
  } catch {
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    memoryState = latest;
    emit();
    return false;
  }
  memoryState = next;
  emit();
  return true;
}

function ensureHydrated() {
  if (typeof window === "undefined") return;
  if (hydrated) return;
  memoryState = readFromStorage();
  hydrated = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    memoryState = readFromStorage();
    emit();
  });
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

export function readAppState(): AppState {
  return getSnapshot();
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function subscribeNever() {
  return () => {};
}

function hydratedSnapshot() {
  ensureHydrated();
  return true;
}

function serverHydratedSnapshot() {
  return false;
}

/** False during SSR and hydration, true once the browser state is readable. */
export function useHasHydrated() {
  return useSyncExternalStore(subscribeNever, hydratedSnapshot, serverHydratedSnapshot);
}

export function setProfile(profile: Profile): boolean {
  const spoken = [
    profile.name,
    profile.email,
    profile.phone,
    profile.hobbies,
    profile.resumeText,
    profile.locationPref,
  ]
    .filter((part): part is string => typeof part === "string")
    .join("\n");
  if (hasBlockedLanguage(spoken)) return false;
  const clean = sanitizeProfile(profile);
  if (!clean) return false;
  const city = clean.locationPref.trim();
  const pinned = Boolean(clean.geo && Number.isFinite(clean.geo.lat));
  if (!city && !pinned) return false;
  return commit((latest) => ({
    ...latest,
    profile: {
      ...clean,
      locationPref: city,
      createdAt: clean.createdAt || serverNowISO(),
      updatedAt: serverNowISO(),
    },
  }));
}

export function updateResume(resumeText: string): boolean {
  if (typeof resumeText !== "string" || resumeText.trim().length < 40) return false;
  let wrote = false;
  const ok = commit((latest) => {
    if (!latest.profile) return latest;
    wrote = true;
    return {
      ...latest,
      profile: { ...latest.profile, resumeText },
    };
  });
  return ok && wrote;
}

export function setGeo(geo: NonNullable<Profile["geo"]>): boolean {
  if (!Number.isFinite(geo.lat) || !Number.isFinite(geo.lng)) return false;
  return commit((latest) => {
    if (!latest.profile) return latest;
    return {
      ...latest,
      profile: {
        ...latest.profile,
        geo: { ...geo, updatedAt: serverNowISO() },
      },
    };
  });
}

export function rememberJobs(jobs: Job[]) {
  commit((latest) => {
    const jobCatalog = { ...latest.jobCatalog };
    for (const job of jobs) jobCatalog[job.id] = job;
    return { ...latest, jobCatalog };
  });
}

export function getCachedJob(jobId: string): Job | undefined {
  return getSnapshot().jobCatalog[jobId];
}

export function skipJob(jobId: string, job?: Job) {
  commit((latest) => {
    if (latest.skippedIds.includes(jobId)) return latest;
    const jobCatalog = { ...latest.jobCatalog };
    if (job) jobCatalog[job.id] = job;
    return {
      ...latest,
      skippedIds: [...latest.skippedIds, jobId],
      jobCatalog,
    };
  });
}

/**
 * Take back the last swipe on a job. A save that already has a written note
 * or a status past "ready" stays, because that is real work, not a misswipe.
 */
export function undoSwipe(jobId: string): boolean {
  let undone = false;
  commit((latest) => {
    const skipped = latest.skippedIds.includes(jobId);
    const app = latest.applications.find((item) => item.jobId === jobId);
    const hasNote = latest.wanted.some((item) => item.jobId === jobId);
    const dropApp = Boolean(app && app.status === "ready" && !hasNote);
    if (!skipped && !dropApp) return latest;
    undone = true;
    return {
      ...latest,
      skippedIds: skipped
        ? latest.skippedIds.filter((id) => id !== jobId)
        : latest.skippedIds,
      applications: dropApp
        ? latest.applications.filter((item) => item.jobId !== jobId)
        : latest.applications,
    };
  });
  return undone;
}

export function rightSwipeJob(jobId: string, docs: TailoredDocs, job?: Job) {
  commit((latest) => {
    if (latest.applications.some((app) => app.jobId === jobId)) return latest;
    const day = todayKey();
    const unlocksToday = latest.unlockDay === day ? latest.unlocksToday + 1 : 1;
    const application: TrackedApplication = {
      jobId,
      status: "ready",
      swipedAt: serverNowISO(),
      docs,
    };
    const jobCatalog = { ...latest.jobCatalog };
    if (job) jobCatalog[job.id] = job;
    return {
      ...latest,
      skippedIds: latest.skippedIds.filter((id) => id !== jobId),
      applications: [application, ...latest.applications],
      freeRightSwipesUsed: latest.freeRightSwipesUsed + 1,
      unlockDay: day,
      unlocksToday,
      jobCatalog,
    };
  });
}

export function saveWantedEmail(entry: WantedEmail, job?: Job) {
  const to = tidyEmail(asString(entry.to));
  commit((latest) => {
    const jobCatalog = { ...latest.jobCatalog };
    if (job) jobCatalog[job.id] = job;
    const next: WantedEmail = {
      jobId: entry.jobId,
      to,
      subject: asString(entry.subject).slice(0, 200),
      body: asString(entry.body).slice(0, 8000),
      foundOn: asFoundOn(entry.foundOn),
      sentAt: asSentAt(entry.sentAt),
      ...messageFields(entry),
    };
    return {
      ...latest,
      wanted: [next, ...latest.wanted.filter((item) => item.jobId !== entry.jobId)],
      jobCatalog,
    };
  });
}

export function updateApplicationStatus(jobId: string, status: ApplicationStatus) {
  if (!STATUSES.has(status)) return;
  commit((latest) => ({
    ...latest,
    applications: latest.applications.map((app) =>
      app.jobId === jobId ? { ...app, status } : app,
    ),
  }));
}

export function updateApplicationDocs(jobId: string, docs: TailoredDocs) {
  commit((latest) => ({
    ...latest,
    applications: latest.applications.map((app) =>
      app.jobId === jobId ? { ...app, docs } : app,
    ),
  }));
}

/** Change only the personal-ranking answers, from the deck's "tune" sheet. */
export function setTaste(input: {
  into?: Profile["into"];
  languages?: Profile["languages"];
  hoursWanted?: HoursWanted;
}): boolean {
  let wrote = false;
  const ok = commit((latest) => {
    if (!latest.profile) return latest;
    wrote = true;
    return {
      ...latest,
      profile: {
        ...latest.profile,
        into: input.into ?? latest.profile.into,
        languages: input.languages ?? latest.profile.languages,
        hoursWanted: input.hoursWanted ?? latest.profile.hoursWanted,
        updatedAt: serverNowISO(),
      },
    };
  });
  return ok && wrote;
}

/**
 * Forget what the deck learned from swipes. Saved jobs and skipped cards stay
 * where they are; they just stop steering the order.
 */
export function forgetTaste() {
  commit((latest) => ({
    ...latest,
    tasteFrom: serverNowISO(),
    tasteSkipsFrom: latest.skippedIds.length,
  }));
}

export function setBilling(billing: BillingState): boolean {
  const plan =
    billing.plan === "weekly" || billing.plan === "monthly" || billing.plan === "free"
      ? billing.plan
      : "free";
  const active = Boolean(billing.active) && (plan === "weekly" || plan === "monthly");
  return commit((latest) => ({
    ...latest,
    billing: {
      plan: active ? plan : "free",
      active,
      // Only a pre-accounts checkout id, kept so the plan can move to an account.
      sessionId: typeof billing.sessionId === "string" ? billing.sessionId.slice(0, 200) : undefined,
      dev: active && billing.dev === true ? true : undefined,
      endsAt:
        active && typeof billing.endsAt === "number" && Number.isFinite(billing.endsAt) ? billing.endsAt : undefined,
      updatedAt: serverNowISO(),
    },
  }));
}

/**
 * Clear saved jobs, emails and answers. The plan and the browser id that owns it
 * stay, so a paying user is never locked out by tidying up.
 */
export function resetAppState() {
  commit((latest) => ({
    ...EMPTY_STATE,
    billing: latest.billing,
    clientRef: latest.clientRef || newClientRef(),
    unlockDay: todayKey(),
  }));
}

function cleanCatalog(value: Record<string, unknown>): Record<string, Job> {
  const out: Record<string, Job> = {};
  for (const [id, raw] of Object.entries(value).slice(0, 3000)) {
    if (!raw || typeof raw !== "object") continue;
    const job = raw as Partial<Job>;
    if (
      job.id !== id ||
      typeof job.company !== "string" ||
      typeof job.title !== "string" ||
      typeof job.snippet !== "string" ||
      !Array.isArray(job.tags) ||
      !Array.isArray(job.requirements) ||
      typeof job.sourceUrl !== "string" ||
      !/^https?:\/\//.test(job.sourceUrl)
    ) {
      continue;
    }
    out[id] = job as Job;
  }
  return out;
}

/** This device's copy of what follows the account between devices. */
export function exportSyncBlob(): SyncBlob {
  return toSyncBlob(getSnapshot());
}

/**
 * Put a merged copy (see mergeSync) into this device. Everything goes through
 * the same cleaning as local storage, so a bad server copy can't break the app.
 */
export function applySyncBlob(blob: SyncBlob): boolean {
  return commit((latest) => ({
    ...latest,
    profile: blob.profile ?? latest.profile,
    applications: blob.applications,
    skippedIds: blob.skippedIds,
    wanted: blob.wanted,
    jobCatalog: { ...latest.jobCatalog, ...cleanCatalog(blob.jobCatalog) },
    tasteFrom: blob.tasteFrom,
    tasteSkipsFrom: blob.tasteSkipsFrom,
  }));
}

/** Called after every saved change; used by the account sync to know when to push. */
export function subscribeAppState(listener: () => void) {
  return subscribe(listener);
}
