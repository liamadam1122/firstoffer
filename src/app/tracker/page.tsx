"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { getJobById } from "@/data/jobs";
import {
  resetAppState,
  updateApplicationStatus,
  useAppState,
  useHasHydrated,
} from "@/lib/store";
import {
  STATUS_LABELS,
  type ApplicationStatus,
} from "@/lib/types";

const STATUSES: ApplicationStatus[] = [
  "ready",
  "submitted",
  "interview",
  "offer",
  "closed",
];

export default function TrackerPage() {
  const hydrated = useHasHydrated();
  const state = useAppState();

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-20 text-center text-white/50">loading tracker…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            tracker
          </h1>
          <p className="mt-2 text-white/55">
            everything you right-swiped. update status when you actually hit submit.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/stack" className="btn-primary text-sm">
            swipe more
          </Link>
          {state.applications.length > 0 && (
            <button
              type="button"
              className="btn-ghost text-sm"
              onClick={() => {
                if (window.confirm("reset local FirstOffer data?")) resetAppState();
              }}
            >
              reset demo
            </button>
          )}
        </div>
      </div>

      {state.applications.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-white/15 bg-white/[0.03] px-6 py-16 text-center">
          <p className="font-display text-2xl text-white">nothing tracked yet</p>
          <p className="mt-2 max-w-sm text-white/55">
            right-swipe a role to generate docs — it shows up here automatically.
          </p>
          <Link href={state.profile?.resumeText ? "/stack" : "/onboarding"} className="btn-primary mt-6">
            {state.profile?.resumeText ? "open stack" : "get started"}
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {state.applications.map((app) => {
            const job = getJobById(app.jobId);
            if (!job) return null;
            return (
              <li
                key={app.jobId}
                className="rounded-[1.4rem] border border-white/10 bg-[var(--panel)] p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-white/40">
                      {job.type.replace("-", " ")}
                    </p>
                    <h2 className="mt-1 font-display text-xl text-white">
                      {job.company}
                    </h2>
                    <p className="text-sm text-white/60">{job.title}</p>
                    <p className="mt-2 text-xs text-white/40">
                      swiped {new Date(app.swipedAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-col items-stretch gap-2 sm:items-end">
                    <select
                      className="field w-full sm:w-48 py-2 text-sm"
                      value={app.status}
                      onChange={(e) =>
                        updateApplicationStatus(
                          app.jobId,
                          e.target.value as ApplicationStatus,
                        )
                      }
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <Link
                        href={`/docs/${app.jobId}`}
                        className="btn-ghost text-sm"
                      >
                        docs
                      </Link>
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-ghost text-sm"
                      >
                        apply page
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
