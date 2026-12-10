"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { IconBookmark, IconExternal } from "@/components/Icons";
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
        <p className="py-24 text-[var(--muted)]">Loading…</p>
      </AppShell>
    );
  }

  const sentCount = state.applications.filter((app) =>
    state.wanted.some((item) => item.jobId === app.jobId && item.sentAt),
  ).length;

  return (
    <AppShell>
      <div className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">your list</p>
          <h1 className="page-title mt-2">Saved jobs</h1>
          {state.applications.length > 0 && (
            <p className="mt-3 font-mono text-sm text-[var(--muted)]">
              {state.applications.length} saved · {sentCount} sent
            </p>
          )}
        </div>
        {state.applications.length > 0 && (
          <Link href="/stack" className="btn-primary w-fit">
            Find more jobs
          </Link>
        )}
      </div>

      {state.applications.length === 0 ? (
        <div className="empty-state items-start">
          <span className="grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-[var(--ink)] bg-[var(--pop)]">
            <IconBookmark size={22} />
          </span>
          <p className="page-title mt-4">Nothing saved yet</p>
          <p className="page-lede mt-3">
            Swipe right on a job, or write an application, and it lands here so you can
            keep track of who you’ve emailed.
          </p>
          <Link
            href={state.profile ? "/stack" : "/account"}
            className="btn-primary mt-7 w-fit"
          >
            {state.profile ? "Go to my jobs" : "Set up your account"}
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4">
          {state.applications.map((app, index) => {
            const job = state.jobCatalog[app.jobId] || getJobById(app.jobId);
            if (!job) return null;
            const sent = state.wanted.some(
              (item) => item.jobId === app.jobId && item.sentAt,
            );
            return (
              <motion.li
                key={app.jobId}
                className="surface px-5 py-5 sm:px-6"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: Math.min(index, 8) * 0.04,
                  duration: 0.4,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="status-pill" data-status={app.status}>
                        {STATUS_LABELS[app.status]}
                      </span>
                      {job.payBand ? (
                        <span className="font-mono text-xs font-semibold text-[var(--ink-soft)]">
                          {job.payBand}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="break-anywhere mt-3 font-display text-[1.6rem] font-bold leading-tight text-[var(--ink)]">
                      {job.company}
                    </h2>
                    {job.title && job.title !== job.company ? (
                      <p className="break-anywhere mt-1 text-sm font-semibold text-[var(--ink-soft)]">
                        {job.title}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      Saved{" "}
                      {new Date(app.swipedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-3 sm:w-56">
                    <label className="sr-only" htmlFor={`status-${app.jobId}`}>
                      Status for {job.company}
                    </label>
                    <select
                      id={`status-${app.jobId}`}
                      className="field py-2.5 text-sm font-semibold"
                      value={app.status}
                      onChange={(e) =>
                        updateApplicationStatus(
                          app.jobId,
                          e.target.value as ApplicationStatus,
                        )
                      }
                    >
                      {(sent ? STATUSES : (["ready", "closed"] as ApplicationStatus[])).map(
                        (status) => (
                          <option key={status} value={status}>
                            {STATUS_LABELS[status]}
                          </option>
                        ),
                      )}
                    </select>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      <Link href={`/docs/${app.jobId}`} className="btn-text text-sm">
                        My application
                      </Link>
                      <a
                        href={job.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-text inline-flex items-center gap-1 text-sm"
                      >
                        Posting <IconExternal size={13} />
                      </a>
                    </div>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      {state.applications.length > 0 && (
        <div className="mt-10 border-t border-[var(--line)] pt-6">
          <button
            type="button"
            className="btn-text text-sm text-[var(--muted)]"
            onClick={() => {
              if (
                window.confirm(
                  "Clear everything saved on this device? Your saved jobs, emails and answers will be deleted.",
                )
              ) {
                resetAppState();
              }
            }}
          >
            Clear everything on this device
          </button>
        </div>
      )}
    </AppShell>
  );
}
