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
        <p className="py-24 text-[var(--muted)]">loading tracker…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">tracker</h1>
          <p className="page-lede mt-4">
            roles you right-swiped. flip the status when you actually hit submit.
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
                if (window.confirm("wipe local firstoffer data?")) resetAppState();
              }}
            >
              reset
            </button>
          )}
        </div>
      </div>

      {state.applications.length === 0 ? (
        <div className="flex flex-1 flex-col justify-center border border-dashed border-[var(--line-strong)] px-6 py-16">
          <p className="page-title">empty so far</p>
          <p className="page-lede mt-3">
            right-swipe something and it lands here with the docs attached.
          </p>
          <Link
            href={state.profile?.resumeText ? "/stack" : "/onboarding"}
            className="btn-primary mt-7 w-fit"
          >
            {state.profile?.resumeText ? "open stack" : "get started"}
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {state.applications.map((app) => {
            const job = getJobById(app.jobId);
            if (!job) return null;
            return (
              <li key={app.jobId} className="py-5 sm:py-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="eyebrow">{job.type.replace("-", " ")}</p>
                    <h2 className="mt-1 font-display text-2xl text-[var(--cream)]">
                      {job.company}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--muted)]">{job.title}</p>
                    <p className="mt-3 text-xs text-[var(--muted)]">
                      {new Date(app.swipedAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-2.5 sm:w-52">
                    <select
                      className="field py-2.5 text-sm"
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
                    <div className="flex gap-4 pt-1">
                      <Link href={`/docs/${app.jobId}`} className="btn-text text-sm">
                        docs
                      </Link>
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-text text-sm"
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
