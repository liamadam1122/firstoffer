"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Paywall } from "@/components/Paywall";
import { getJobById } from "@/data/jobs";
import { entitlementsFor, FREE_TRACKER_VISIBLE } from "@/lib/entitlements";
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
  const entitlements = entitlementsFor(state.billing.plan, state.billing.active);

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">loading tracker…</p>
      </AppShell>
    );
  }

  const visible = entitlements.fullTracker
    ? state.applications
    : state.applications.slice(0, entitlements.trackerVisible);
  const hiddenCount = Math.max(
    0,
    state.applications.length - visible.length,
  );

  return (
    <AppShell>
      <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">saved</h1>
          <p className="page-lede mt-4">Jobs you kept on this phone.</p>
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
                if (window.confirm("Clear the jobs and answers saved in this browser?")) resetAppState();
              }}
            >
              clear this phone
            </button>
          )}
        </div>
      </div>

      {state.applications.length === 0 ? (
        <div className="empty-state">
          <p className="page-title">nothing saved yet</p>
          <p className="page-lede mt-3">
            When a job feels closer to what you want, swipe it right and it shows up here.
          </p>
          <Link
            href={state.profile ? "/stack" : "/onboarding"}
            className="btn-primary mt-7 w-fit"
          >
            {state.profile ? "back to the jobs" : "let’s start"}
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {visible.map((app) => {
              const job =
                state.jobCatalog[app.jobId] || getJobById(app.jobId);
              if (!job) return null;
              return (
                <li key={app.jobId} className="py-5 sm:py-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="eyebrow">{job.payBand || "saved"}</p>
                      <h2 className="break-anywhere mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                        {job.company}
                      </h2>
                      <p className="break-anywhere mt-1 text-sm text-[var(--muted)]">{job.title}</p>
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
                        {(state.wanted.some((item) => item.jobId === app.jobId && item.sentAt)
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

          {hiddenCount > 0 && (
            <div className="mt-8">
              <Paywall
                clientRef={state.clientRef}
                hook={`You’ve got ${hiddenCount} more saved.`}
                title="see the rest of your list"
                body={`Free shows ${FREE_TRACKER_VISIBLE}. Weekly is $4. Monthly is $12.`}
              />
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
