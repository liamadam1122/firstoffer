"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { SwipeDeck } from "@/components/SwipeDeck";
import { Paywall } from "@/components/Paywall";
import { entitlementsFor } from "@/lib/entitlements";
import type { Job } from "@/lib/job";
import {
  rememberJobs,
  rightSwipeJob,
  skipJob,
  useAppState,
  useHasHydrated,
} from "@/lib/store";
import {
  profileReady,
  type HoursWanted,
  type Lane,
  type Profile,
  type TailoredDocs,
} from "@/lib/types";

function hoursScore(job: Job, wanted: HoursWanted | undefined) {
  const hours = job.statedHoursMax;
  const effort = job.effort || "";
  if (wanted === "few") {
    if (/side job|15–25|3 days/.test(effort)) return 4;
    if (hours != null && hours <= 20) return 4;
    if (hours != null && hours >= 32) return -2;
    if (/internship/i.test(effort)) return 1;
  }
  if (wanted === "shifts") {
    if (hours != null && hours <= 25) return 3;
    if (/side job|internship/i.test(effort)) return 2;
    if (hours != null && hours >= 40) return -1;
  }
  if (wanted === "part") {
    if (hours != null && hours <= 32) return 2;
    if (hours != null && hours >= 40) return -1;
  }
  return 0;
}

function scoreJob(
  job: Job,
  profile: Profile,
  liked: Set<string>,
  skipped: Set<string>,
) {
  let score = hoursScore(job, profile.hoursWanted);
  if (job.payBand) score += 1;
  for (const tag of job.tags) {
    if (profile.willDo?.includes(tag as Lane)) score += 5;
    else if (profile.likes?.includes(tag as Lane)) score += 2;
    if (liked.has(tag)) score += 4;
    if (skipped.has(tag)) score -= 3;
  }
  return score;
}

function likeDocs(job: Job): TailoredDocs {
  return {
    resume: "",
    coverLetter: "",
    checklist: ["Open the posting.", "Apply on their site."],
    generatedAt: new Date().toISOString(),
  };
}

export function StackScreen() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const entitlements = entitlementsFor(state.billing.plan, state.billing.active);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [note, setNote] = useState("pulling jobs…");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const profile = state.profile;

  useEffect(() => {
    if (!hydrated) return;
    if (!profileReady(profile)) {
      router.replace(profile ? "/onboarding" : "/");
    }
  }, [hydrated, profile, router]);

  useEffect(() => {
    if (!hydrated || !profileReady(profile) || !profile) return;
    let cancelled = false;
    const ac = new AbortController();
    const killer = window.setTimeout(() => ac.abort(), 22000);
    const params = new URLSearchParams();
    if (profile.locationPref) params.set("city", profile.locationPref);
    if (profile.geo) {
      params.set("lat", String(profile.geo.lat));
      params.set("lng", String(profile.geo.lng));
    }
    params.set("maxMinutes", String(profile.maxMinutes || 15));
    setReady(false);
    setError(null);
    setNote("pulling jobs…");
    (async () => {
      try {
        const res = await fetch(`/api/jobs?${params}`, { signal: ac.signal });
        const data = (await res.json()) as {
          jobs?: Job[];
          note?: string;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setJobs([]);
          setError(data.error || "couldn’t load jobs.");
          return;
        }
        setJobs(data.jobs || []);
        rememberJobs(data.jobs || []);
        setNote(data.note || "");
      } catch {
        if (cancelled) return;
        setJobs([]);
        setError("couldn’t load jobs.");
      } finally {
        window.clearTimeout(killer);
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
      ac.abort();
      window.clearTimeout(killer);
    };
  }, [hydrated, profile, reloadKey]);

  const seen = useMemo(
    () =>
      new Set([
        ...state.skippedIds,
        ...state.applications.map((app) => app.jobId),
      ]),
    [state.skippedIds, state.applications],
  );

  const likedTags = useMemo(() => {
    const tags = new Set<string>();
    for (const app of state.applications) {
      for (const tag of state.jobCatalog[app.jobId]?.tags || []) tags.add(tag);
    }
    return tags;
  }, [state.applications, state.jobCatalog]);

  const skippedTags = useMemo(() => {
    const tags = new Set<string>();
    for (const id of state.skippedIds) {
      for (const tag of state.jobCatalog[id]?.tags || []) {
        if (!likedTags.has(tag)) tags.add(tag);
      }
    }
    return tags;
  }, [state.skippedIds, state.jobCatalog, likedTags]);

  const ranked = useMemo(() => {
    if (!profile) return [];
    return [...jobs]
      .filter((job) => !seen.has(job.id))
      .sort(
        (a, b) =>
          scoreJob(b, profile, likedTags, skippedTags) -
          scoreJob(a, profile, likedTags, skippedTags),
      );
  }, [jobs, seen, profile, likedTags, skippedTags]);

  const freeLeft = entitlements.active
    ? ranked.length
    : Math.max(0, entitlements.browseCards - seen.size);
  const queue = ranked.slice(0, freeLeft);
  const browsedPastFree =
    !entitlements.active && freeLeft === 0 && ranked.length > 0;

  if (!hydrated || !profileReady(profile)) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">first jobs</p>
          <h1 className="page-title mt-1">{profile?.locationPref || "swipe"}</h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
            right, more like this. left, nothing like this.
          </p>
        </div>
        {!entitlements.active && (
          <Link href="/billing" className="btn-text text-sm">
            weekly $4 · monthly $12
          </Link>
        )}
      </div>

      {!ready && <p className="text-[var(--muted)]">{note || "pulling jobs…"}</p>}

      {ready && error && (
        <div className="empty-state">
          <p className="page-title">couldn’t load jobs</p>
          <p className="page-lede mt-3">{error}</p>
          <button
            type="button"
            className="btn-primary mt-6 w-fit"
            onClick={() => setReloadKey((n) => n + 1)}
          >
            try again
          </button>
        </div>
      )}

      {ready && !error && browsedPastFree && (
        <Paywall
          clientRef={state.clientRef}
          hook="you already know which ones feel like a first job."
          title="want the rest?"
          body="weekly is $4. monthly is $12. Stripe runs the checkout."
        />
      )}

      {ready && !error && !browsedPastFree && queue.length === 0 && (
        <div className="empty-state">
          <p className="page-title">nothing in range</p>
          <p className="page-lede mt-3">
            {note || `nothing close enough in ${profile?.locationPref}.`}
          </p>
          <Link href="/onboarding" className="btn-primary mt-6 w-fit">
            change city or distance
          </Link>
        </div>
      )}

      {ready && !error && !browsedPastFree && queue.length > 0 && (
        <SwipeDeck
          jobs={queue}
          onSkip={(job) => skipJob(job.id, job)}
          onLike={(job) => rightSwipeJob(job.id, likeDocs(job), job)}
          emptyTitle="caught up"
          emptyBody="that’s the pile for now."
        />
      )}
    </AppShell>
  );
}
