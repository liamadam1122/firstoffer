"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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

type Mode = "roles" | "nearby";

export default function StackPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const entitlements = entitlementsFor(state.billing.plan, state.billing.active);

  const [mode, setMode] = useState<Mode>("roles");
  const [jobs, setJobs] = useState<Job[]>(FALLBACK_JOBS);
  const [jobsNote, setJobsNote] = useState(
    "showing verified fallbacks while live boards load…",
  );
  const [jobsLive, setJobsLive] = useState(false);
  const [nearby, setNearby] = useState<Job[]>([]);
  const [nearbyNote, setNearbyNote] = useState<string | null>(null);
  const [nearbyBusy, setNearbyBusy] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [showUnlockPaywall, setShowUnlockPaywall] = useState(false);
  const [hookJob, setHookJob] = useState<Job | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/jobs");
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
          setJobsNote(data.note);
        } else {
          setJobs(FALLBACK_JOBS);
          rememberJobs(FALLBACK_JOBS);
          setJobsNote("using verified fallback postings");
        }
      } catch {
        if (!cancelled) {
          setJobs(FALLBACK_JOBS);
          rememberJobs(FALLBACK_JOBS);
          setJobsNote("offline — verified fallback postings only");
        }
      }
    })();
    return () => {
      cancelled = true;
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

  async function runNearbyScan(coords?: { lat: number; lng: number }) {
    setNearbyBusy(true);
    setGeoError(null);
    try {
      let lat = coords?.lat ?? state.profile?.geo?.lat;
      let lng = coords?.lng ?? state.profile?.geo?.lng;

      if (lat == null || lng == null) {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error("geolocation unavailable"));
            return;
          }
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 12000,
          });
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        setGeo({
          lat,
          lng,
          updatedAt: new Date().toISOString(),
        });
      }

      const res = await fetch(
        `/api/nearby?lat=${lat}&lng=${lng}&paid=${entitlements.active ? "1" : "0"}`,
      );
      const data = (await res.json()) as {
        jobs: Job[];
        note: string;
        place?: string;
      };
      rememberJobs(data.jobs || []);
      setNearby(data.jobs || []);
      setNearbyNote(
        `${data.place ? data.place + " · " : ""}${data.note || ""}`.trim(),
      );
      if (data.place) {
        setGeo({
          lat: lat!,
          lng: lng!,
          label: data.place,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch {
      setGeoError(
        "location blocked or timed out. allow location to see nearby help asks — or keep swiping remote/official boards.",
      );
    } finally {
      setNearbyBusy(false);
    }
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
      <div className="mb-6 flex flex-col gap-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">
            {jobsLive ? "live boards" : "verified fallback"} · we don’t invent jobs or pay
          </p>
          <h1 className="page-title mt-2">swipe real openings</h1>
        </div>
        <p className="max-w-[16rem] text-sm leading-relaxed text-[var(--muted)] sm:text-right">
          {jobsNote}
        </p>
      </div>

      <div className="mb-7 flex gap-2 border-b border-[var(--line)]">
        {(
          [
            ["roles", "roles"],
            ["nearby", "nearby help"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`-mb-px border-b-2 px-3 py-2 text-sm transition ${
              mode === id
                ? "border-[var(--lime)] text-[var(--cream)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--cream)]"
            }`}
            onClick={() => {
              setMode(id);
              if (id === "nearby" && nearby.length === 0 && !nearbyBusy) {
                void runNearbyScan();
              }
            }}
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
            body={`free covers ${FREE_DAILY_UNLOCKS} tailored doc packs / day. weekly or monthly buys more unlocks, the full nearby scan, and your whole tracker — so you can actually finish applies.`}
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

      {mode === "roles" && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--muted)]">
            <p>
              {roleQueue.length} in this free slice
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
              hook="you burned through the free cards on real postings — next ones stay behind the weekly/monthly unlock."
              title="want the rest of the stack?"
              body="you already saw we’re not inventing Shopify fantasy salaries. paid keeps feeding real boards + nearby help asks + more doc unlocks."
            />
          ) : (
            <SwipeDeck
              jobs={roleQueue}
              onSkip={(job) => skipJob(job.id, job)}
              onLike={tryUnlock}
              emptyTitle="caught up"
              emptyBody="no more free cards right now. check nearby help, or upgrade for a wider pile."
            />
          )}
        </>
      )}

      {mode === "nearby" && (
        <div className="space-y-6">
          <div className="max-w-xl">
            <p className="page-lede">
              places near you that publicly asked for help — volunteer boards, local open
              asks, real postings. not invented remote salaries.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn-primary"
                disabled={nearbyBusy}
                onClick={() => void runNearbyScan()}
              >
                {nearbyBusy ? "scanning…" : state.profile.geo ? "refresh nearby" : "use my location"}
              </button>
              {!entitlements.active && nearby.length > 0 && (
                <Link href="/billing" className="btn-ghost">
                  unlock full radius
                </Link>
              )}
            </div>
            {geoError && (
              <p className="mt-3 text-sm text-[var(--coral)]">{geoError}</p>
            )}
            {nearbyNote && (
              <p className="mt-3 text-sm text-[var(--muted)]">{nearbyNote}</p>
            )}
          </div>

          {nearby.length === 0 && !nearbyBusy && (
            <p className="text-sm text-[var(--muted)]">
              hit “use my location” to preview nearby help. free shows {FREE_NEARBY_PREVIEW}{" "}
              clear cards; the rest stays locked until you subscribe.
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {previewNearby.map((job) => (
              <div key={job.id} className="relative min-h-[22rem]">
                <JobCardStatic job={job} />
                <div className="mt-3 flex gap-3">
                  <a
                    href={job.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-text text-sm"
                  >
                    open source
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

          {!entitlements.active && nearby.length > FREE_NEARBY_PREVIEW && (
            <Paywall
              compact
              clientRef={state.clientRef}
              hook="you already saw a couple real nearby asks — the wider radius is the paid part."
              title="unlock the full nearby scan"
              body={`free peeks at ${FREE_NEARBY_PREVIEW} cards. weekly ($4) or monthly ($12) opens the full radius + more daily applies + tracker.`}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
