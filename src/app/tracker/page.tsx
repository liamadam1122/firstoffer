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
        <p className="py-24 text-center text-[var(--muted)]">loading tracker…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">tracker</h1>
          <p className="page-lede mt-3">
            everything you right-swiped. update status when you actually hit submit.
          </p>
        </div>
        <div className="btn-row flex gap-2">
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
        <div className="flex flex-1 flex-col items-center justify-center rounded-[1.6rem] border border-dashed border-[var(--line-strong)] bg-[var(--panel)]/40 px-6 py-16 text-center">
          <p className="page-title">nothing tracked yet</p>
          <p className="page-lede mx-auto mt-3">
            right-swipe a role to generate docs — it shows up here automatically.
          </p>
          <Link
            href={state.profile?.resumeText ? "/stack" : "/onboarding"}
            className="btn-primary mt-7"
          >
            {state.profile?.resumeText ? "open stack" : "get started"}
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {state.applications.map((app) => {
            const job = getJobById(app.jobId);
            if (!job) return null;
            return (
              <li key={app.jobId} className="surface p-5 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="eyebrow uppercase tracking-[0.14em]">
                      {job.type.replace("-", " ")}
                    </p>
                    <h2 className="mt-2 font-display text-xl text-[var(--cream)]">
                      {job.company}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--muted)]">{job.title}</p>
                    <p className="mt-3 text-xs text-[var(--muted)]">
                      swiped {new Date(app.swipedAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex w-full flex-col items-stretch gap-2.5 sm:w-auto sm:items-end">
                    <select
                      className="field w-full py-2.5 text-sm sm:w-52"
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
                        className="btn-ghost flex-1 text-sm sm:flex-none"
                      >
                        docs
                      </Link>
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-ghost flex-1 text-sm sm:flex-none"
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
