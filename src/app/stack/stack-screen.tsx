"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { JobCardStatic, SwipeDeck } from "@/components/SwipeDeck";
import { Paywall } from "@/components/Paywall";
import { FALLBACK_JOBS } from "@/data/jobs";
import {
  entitlementsFor,
  FREE_DAILY_UNLOCKS,
  FREE_NEARBY_PREVIEW,
} from "@/lib/entitlements";
import type { Job } from "@/lib/job";
import { generateTailoredDocs } from "@/lib/generate-docs";
import {
  rememberJobs,
  rightSwipeJob,
  setGeo,
  skipJob,
  useAppState,
  useHasHydrated,
} from "@/lib/store";

function scoreJob(
  job: Job,
  interests: string[],
  locationPref: string,
  workStyle: string,
) {
  let score = 0;
  for (const tag of job.tags) {
    if (interests.includes(tag) || (tag === "ai" && interests.includes("ai")))
      score += 3;
    if (interests.some((i) => tag.includes(i) || i.includes(tag))) score += 2;
  }
  const loc = locationPref.toLowerCase();
  if (loc.includes("remote") && job.remote) score += 2;
  if (
    job.location
      .toLowerCase()
      .split(/[,\s]+/)
      .some((part) => part && loc.includes(part))
  ) {
    score += 2;
  }
  if (workStyle === "remote" && job.remote) score += 2;
  if (workStyle === "onsite" && !job.remote) score += 1;
  return score;
}

function usableCity(value: string) {
  const trimmed = value.trim();
  if (trimmed.length < 2) return "";
  if (/^(remote|anywhere|near me|flexible|hybrid|onsite)$/i.test(trimmed)) {
    return "";
  }
  return trimmed;
}

type Mode = "roles" | "nearby";

export function StackScreen() {
  const router = useRouter();
  const search = useSearchParams();
  const mode: Mode = search.get("view") === "nearby" ? "nearby" : "roles";
  const hydrated = useHasHydrated();
  const state = useAppState();
  const entitlements = entitlementsFor(state.billing.plan, state.billing.active);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsNote, setJobsNote] = useState("loading boards…");
  const [jobsLive, setJobsLive] = useState(false);
  const [jobsReady, setJobsReady] = useState(false);
  const [nearby, setNearby] = useState<Job[]>([]);
  const [nearbyNote, setNearbyNote] = useState<string | null>(null);
  const [nearbyBusy, setNearbyBusy] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [showUnlockPaywall, setShowUnlockPaywall] = useState(false);
  const [hookJob, setHookJob] = useState<Job | null>(null);
  const bootedNearby = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const ac = new AbortController();
    const killer = window.setTimeout(() => ac.abort(), 22000);
    (async () => {
      try {
        const res = await fetch("/api/jobs", { signal: ac.signal });
        const data = (await res.json()) as {
          jobs: Job[];
          note: string;
          live: boolean;
        };
        if (cancelled) return;
        if (data.jobs?.length) {
          setJobs(data.jobs);
          rememberJobs(data.jobs);
          setJobsLive(Boolean(data.live));
          setJobsNote(data.note || "From public career boards.");
        } else {
          setJobs(FALLBACK_JOBS);
          rememberJobs(FALLBACK_JOBS);
          setJobsLive(false);
          setJobsNote("showing saved postings");
        }
      } catch {
        if (cancelled) return;
        setJobs(FALLBACK_JOBS);
        rememberJobs(FALLBACK_JOBS);
        setJobsLive(false);
        setJobsNote("couldn’t reach the boards. showing saved postings.");
      } finally {
        window.clearTimeout(killer);
        if (!cancelled) setJobsReady(true);
      }
    })();
    return () => {
      cancelled = true;
      ac.abort();
      window.clearTimeout(killer);
    };
  }, []);

  const seen = useMemo(
    () =>
      new Set([
        ...state.skippedIds,
        ...state.applications.map((a) => a.jobId),
      ]),
    [state.skippedIds, state.applications],
  );

  const roleQueue = useMemo(() => {
    if (!state.profile) return [];
    const ranked = [...jobs]
      .filter((job) => !seen.has(job.id))
      .sort(
        (a, b) =>
          scoreJob(
            b,
            state.profile!.interests,
            state.profile!.locationPref,
            state.profile!.workStyle,
          ) -
          scoreJob(
            a,
            state.profile!.interests,
            state.profile!.locationPref,
            state.profile!.workStyle,
          ),
      );
    if (entitlements.active) return ranked;
    return ranked.slice(0, entitlements.browseCards);
  }, [jobs, seen, state.profile, entitlements]);

  const browsedPastFree =
    !entitlements.active &&
    jobs.filter((j) => !seen.has(j.id)).length > entitlements.browseCards &&
    roleQueue.length === 0 &&
    state.skippedIds.length + state.applications.length >= entitlements.browseCards;

  const loadNearby = useCallback(
    async (lat: number, lng: number) => {
      setNearbyBusy(true);
      setGeoError(null);
      try {
        const res = await fetch(
          `/api/nearby?lat=${lat}&lng=${lng}&paid=${entitlements.active ? "1" : "0"}`,
        );
        const data = (await res.json()) as {
          jobs?: Job[];
          note?: string;
          place?: string;
          error?: string;
        };
        if (!res.ok) {
          setGeoError(data.error || "Couldn’t load nearby just now.");
          return;
        }
        rememberJobs(data.jobs || []);
        setNearby(data.jobs || []);
        setNearbyNote(
          `${data.place ? data.place + " · " : ""}${data.note || ""}`.trim(),
        );
        setGeo({
          lat,
          lng,
          label: data.place,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        setGeoError("Couldn’t load nearby just now.");
      } finally {
        setNearbyBusy(false);
      }
    },
    [entitlements.active],
  );

  const searchCity = useCallback(
    async (raw?: string) => {
      const q = (raw ?? cityQuery).trim();
      if (q.length < 2) {
        setGeoError("Type a city first.");
        return;
      }
      setNearby([]);
      setNearbyNote(null);
      setNearbyBusy(true);
      setGeoError(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as {
          lat?: number;
          lng?: number;
          error?: string;
        };
        if (!res.ok || typeof data.lat !== "number" || typeof data.lng !== "number") {
          setNearby([]);
          setNearbyNote(null);
          setGeoError(data.error || "Couldn’t find that city. Try another name.");
          setNearbyBusy(false);
          return;
        }
        await loadNearby(data.lat, data.lng);
      } catch {
        setGeoError("Couldn’t look up that city just now.");
        setNearbyBusy(false);
      }
    },
    [cityQuery, loadNearby],
  );

  useEffect(() => {
    if (!hydrated || mode !== "nearby" || bootedNearby.current) return;
    const profile = state.profile;
    if (!profile?.resumeText) return;
    bootedNearby.current = true;
    const city = usableCity(profile.locationPref);
    if (city) setCityQuery(city);
    if (profile.geo) {
      void loadNearby(profile.geo.lat, profile.geo.lng);
      return;
    }
    if (city) void searchCity(city);
  }, [hydrated, mode, state.profile, loadNearby, searchCity]);

  function shareLocation() {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError("This browser won’t share location. Type a city instead.");
      return;
    }
    setNearby([]);
    setNearbyNote(null);
    setNearbyBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void loadNearby(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setNearbyBusy(false);
        setGeoError("Location was blocked or timed out. Type a city instead.");
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 },
    );
  }

  function tryUnlock(job: Job) {
    if (
      !entitlements.active &&
      state.unlocksToday >= entitlements.dailyUnlocks
    ) {
      setHookJob(job);
      setShowUnlockPaywall(true);
      return;
    }
    const docs = generateTailoredDocs(state.profile!, job);
    rightSwipeJob(job.id, docs, job);
    router.push(`/docs/${job.id}`);
  }

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">loading stack…</p>
      </AppShell>
    );
  }

  if (!state.profile?.resumeText) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col justify-center">
          <p className="page-title">finish setup first</p>
          <p className="page-lede mt-4">name, a city or location, then a resume.</p>
          <button
            type="button"
            className="btn-primary mt-6 w-fit"
            onClick={() =>
              router.push(state.profile ? "/resume" : "/onboarding")
            }
          >
            continue setup
          </button>
        </div>
      </AppShell>
    );
  }

  const previewNearby = nearby.slice(0, FREE_NEARBY_PREVIEW);
  const lockedNearby = entitlements.active
    ? []
    : nearby.slice(FREE_NEARBY_PREVIEW);

  return (
    <AppShell>
      <div className="mb-4 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-5">
        <div>
          <p className="eyebrow">
            {mode === "nearby" ? "nearby" : jobsLive ? "boards" : jobsReady ? "saved postings" : "boards"}
          </p>
          <h1 className="page-title mt-2">
            {mode === "nearby" ? "nearby help" : "your stack"}
          </h1>
        </div>
        {mode === "roles" && (
          <p className="max-w-[16rem] text-sm leading-relaxed text-[var(--muted)] sm:text-right">
            {jobsNote}
          </p>
        )}
      </div>

      <div className="mb-4 flex gap-2 border-b border-[var(--line)] sm:mb-7">
        {(
          [
            ["roles", "roles", "/stack"],
            ["nearby", "nearby help", "/stack?view=nearby"],
          ] as const
        ).map(([id, label, href]) => (
          <button
            key={id}
            type="button"
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition ${
              mode === id
                ? "border-[var(--pop)] font-semibold text-[var(--ink)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
            onClick={() => router.replace(href, { scroll: false })}
          >
            {label}
          </button>
        ))}
      </div>

      {showUnlockPaywall && (
        <div className="mb-8">
          <Paywall
            clientRef={state.clientRef}
            hook={
              hookJob
                ? `you were about to unlock docs for ${hookJob.company} — ${hookJob.title}.`
                : undefined
            }
            title="you hit today’s free unlocks"
            body={`free covers ${FREE_DAILY_UNLOCKS} doc unlocks a day. weekly or monthly adds more unlocks, the full nearby scan, and the whole tracker.`}
          />
          <button
            type="button"
            className="btn-text mt-4 text-sm"
            onClick={() => setShowUnlockPaywall(false)}
          >
            keep browsing
          </button>
        </div>
      )}

      {mode === "roles" && !jobsReady && (
        <div className="empty-state">
          <p className="page-title">loading boards…</p>
          <p className="page-lede mt-3">
            internships and first jobs from public boards.
          </p>
        </div>
      )}

      {mode === "roles" && jobsReady && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--muted)]">
            <p>
              {roleQueue.length} {roleQueue.length === 1 ? "card" : "cards"}
              {!entitlements.active &&
                ` · ${Math.max(0, entitlements.dailyUnlocks - state.unlocksToday)} unlocks left today`}
            </p>
            {!entitlements.active && (
              <Link href="/billing" className="btn-text text-sm">
                weekly $4 · monthly $12
              </Link>
            )}
          </div>

          {browsedPastFree ? (
            <Paywall
              clientRef={state.clientRef}
              hook="you used the free cards. the next ones are on weekly or monthly."
              title="want the rest of the stack?"
              body="weekly or monthly keeps new cards coming, opens the full nearby scan, and adds more doc unlocks."
            />
          ) : (
            <SwipeDeck
              jobs={roleQueue}
              onSkip={(job) => skipJob(job.id, job)}
              onLike={tryUnlock}
              emptyTitle="caught up"
              emptyBody="that’s the pile for now. check nearby help, or upgrade for a wider stack."
            />
          )}
        </>
      )}

      {mode === "nearby" && (
        <div className="space-y-6">
          <div className="max-w-xl">
            <p className="page-lede">
              type a city, or share location. nearby help uses that place.
            </p>
            <form
              className="mt-5"
              onSubmit={(event) => {
                event.preventDefault();
                void searchCity();
              }}
            >
              <label className="block" htmlFor="nearby-city">
                <span className="eyebrow">city</span>
                <input
                  id="nearby-city"
                  className="field mt-2"
                  placeholder="New York or Amsterdam"
                  value={cityQuery}
                  onChange={(event) => setCityQuery(event.target.value)}
                  autoComplete="address-level2"
                />
              </label>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <button
                  type="submit"
                  className="btn-primary sm:w-auto"
                  disabled={nearbyBusy || cityQuery.trim().length < 2}
                >
                  {nearbyBusy ? "searching…" : "search this city"}
                </button>
                <button
                  type="button"
                  className="btn-ghost sm:w-auto"
                  disabled={nearbyBusy}
                  onClick={shareLocation}
                >
                  share location
                </button>
              </div>
            </form>
            {geoError && <p className="notice mt-4">{geoError}</p>}
            {nearbyNote && !geoError && nearby.length > 0 && (
              <p className="mt-3 text-sm text-[var(--muted)]">{nearbyNote}</p>
            )}
            {!entitlements.active && nearby.length > FREE_NEARBY_PREVIEW && (
              <Link href="/billing" className="btn-text mt-4 inline-flex text-sm">
                unlock full radius
              </Link>
            )}
          </div>

          {nearbyBusy && nearby.length === 0 && (
            <div className="empty-state">
              <p className="page-title">looking nearby…</p>
              <p className="page-lede mt-3">checking boards around that place.</p>
            </div>
          )}

          {!nearbyBusy && !geoError && nearby.length === 0 && (
            <div className="empty-state">
              <p className="page-title">
                {nearbyNote ? "nothing in range" : "where should we look?"}
              </p>
              <p className="page-lede mt-3">
                {nearbyNote ||
                  "Type a city, or share location. Nearby help uses that."}
              </p>
            </div>
          )}

          {nearby.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {previewNearby.map((job) => (
                <div key={job.id} className="relative">
                  <JobCardStatic job={job} />
                  <div className="mt-3 flex gap-4">
                    <a
                      href={job.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-text text-sm"
                    >
                      open posting
                    </a>
                    <button
                      type="button"
                      className="btn-text text-sm"
                      onClick={() => tryUnlock(job)}
                    >
                      unlock docs
                    </button>
                  </div>
                </div>
              ))}
              {lockedNearby.slice(0, 2).map((job) => (
                <div key={job.id} className="relative min-h-[22rem]">
                  <JobCardStatic job={job} locked />
                </div>
              ))}
            </div>
          )}

          {!entitlements.active && nearby.length > FREE_NEARBY_PREVIEW && (
            <Paywall
              compact
              clientRef={state.clientRef}
              hook="the rest of this scan is on weekly or monthly."
              title="unlock the full nearby scan"
              body={`free shows ${FREE_NEARBY_PREVIEW} cards. weekly ($4) or monthly ($12) opens a wider radius, more unlocks, and the full tracker.`}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
