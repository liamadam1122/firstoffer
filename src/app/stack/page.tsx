"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { SwipeDeck } from "@/components/SwipeDeck";
import { SEED_JOBS, type Job } from "@/data/jobs";
import { generateTailoredDocs } from "@/lib/generate-docs";
import {
  rightSwipeJob,
  skipJob,
  useAppState,
  useHasHydrated,
} from "@/lib/store";

function scoreJob(job: Job, interests: string[], locationPref: string, workStyle: string) {
  let score = 0;
  for (const tag of job.tags) {
    if (interests.includes(tag) || (tag === "ai" && interests.includes("ai"))) score += 3;
    if (interests.some((i) => tag.includes(i) || i.includes(tag))) score += 2;
  }
  const loc = locationPref.toLowerCase();
  if (loc.includes("remote") && job.remote) score += 2;
  if (job.location.toLowerCase().split(/[,\s]+/).some((part) => part && loc.includes(part))) {
    score += 2;
  }
  if (workStyle === "remote" && job.remote) score += 2;
  if (workStyle === "onsite" && !job.remote) score += 1;
  return score;
}

export default function StackPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();

  const queue = useMemo(() => {
    if (!state.profile) return [];
    const seen = new Set([
      ...state.skippedIds,
      ...state.applications.map((a) => a.jobId),
    ]);
    return [...SEED_JOBS]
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
  }, [state]);

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-20 text-center text-white/50">loading stack…</p>
      </AppShell>
    );
  }

  if (!state.profile?.resumeText) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="font-display text-2xl">finish setup first</p>
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() =>
              router.push(state.profile ? "/resume" : "/onboarding")
            }
          >
            continue onboarding
          </button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-white/45">
            {queue.length} roles left · curated seed stack
          </p>
          <h1 className="font-display text-3xl font-bold text-white">
            swipe your weekend
          </h1>
        </div>
        <p className="hidden text-right text-xs text-white/40 sm:block">
          right = tailor docs
          <br />
          left = nah
        </p>
      </div>

      <SwipeDeck
        jobs={queue}
        onSkip={(job) => skipJob(job.id)}
        onLike={(job) => {
          const docs = generateTailoredDocs(state.profile!, job);
          rightSwipeJob(job.id, docs);
          router.push(`/docs/${job.id}`);
        }}
      />
    </AppShell>
  );
}
