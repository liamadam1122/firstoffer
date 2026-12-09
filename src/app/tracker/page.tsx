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
        <p className="py-24 text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">saved</h1>
          <p className="page-lede mt-4">Jobs you kept on this phone.</p>
        </div>
        {state.applications.length > 0 && (
          <div className="btn-row flex gap-2">
            <Link href="/stack" className="btn-primary text-sm">
              swipe more
            </Link>
            <button
              type="button"
              className="btn-ghost text-sm"
              onClick={() => {
                if (
                  window.confirm(
                    "Clear the jobs and answers saved in this browser?",
                  )
                ) {
                  resetAppState();
                }
              }}
            >
              clear this phone
            </button>
          </div>
        )}
      </div>

      {state.applications.length === 0 ? (
        <div className="empty-state">
          <p className="page-title">nothing saved yet</p>
          <p className="page-lede mt-3">
            When a job feels closer to what you want, swipe it right and it shows
            up here.
          </p>
          <Link
            href={state.profile ? "/stack" : "/account"}
            className="btn-primary mt-7 w-fit"
          >
            {state.profile ? "back to the jobs" : "set up your account"}
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {state.applications.map((app) => {
            const job = state.jobCatalog[app.jobId] || getJobById(app.jobId);
            if (!job) return null;
            return (
              <li key={app.jobId} className="py-5 sm:py-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="eyebrow">{job.payBand || "saved"}</p>
                    <h2 className="break-anywhere mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                      {job.company}
                    </h2>
                    <p className="break-anywhere mt-1 text-sm text-[var(--muted)]">
                      {job.title}
                    </p>
                    <p className="mt-3 text-xs text-[var(--muted)]">
                      {new Date(app.swipedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                      {" · "}
                      <a
                        href={job.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline-offset-2 hover:underline"
                      >
                        posting
                      </a>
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
                      {(state.wanted.some(
                        (item) => item.jobId === app.jobId && item.sentAt,
                      )
                        ? STATUSES
                        : (["ready", "closed"] as ApplicationStatus[])
                      ).map((status) => (
                        <option key={status} value={status}>
                          {STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-4 pt-1">
                      <Link href={`/docs/${app.jobId}`} className="btn-text text-sm">
                        the note
                      </Link>
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-text text-sm"
                      >
                        apply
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
