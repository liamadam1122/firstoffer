"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { getJobById } from "@/data/jobs";
import {
  updateApplicationDocs,
  updateApplicationStatus,
  useAppState,
  useHasHydrated,
} from "@/lib/store";

type Tab = "resume" | "cover" | "checklist";

export function DocsClient({ jobId }: { jobId: string }) {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [tab, setTab] = useState<Tab>("resume");
  const [copied, setCopied] = useState(false);

  const job = getJobById(jobId);
  const application = useMemo(
    () => state.applications.find((a) => a.jobId === jobId),
    [state.applications, jobId],
  );

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-24 text-center text-[var(--muted)]">loading docs…</p>
      </AppShell>
    );
  }

  if (!job || !application) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="page-title">no docs for this role yet</p>
          <p className="page-lede mx-auto mt-3">right-swipe it on the stack first.</p>
          <button
            type="button"
            className="btn-primary mt-6"
            onClick={() => router.push("/stack")}
          >
            back to stack
          </button>
        </div>
      </AppShell>
    );
  }

  const activeText =
    tab === "resume"
      ? application.docs.resume
      : tab === "cover"
        ? application.docs.coverLetter
        : application.docs.checklist.map((step, i) => `${i + 1}. ${step}`).join("\n");

  async function copyActive() {
    await navigator.clipboard.writeText(activeText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <AppShell>
      <div className="mb-7 max-w-3xl">
        <p className="eyebrow">tailored for</p>
        <h1 className="page-title mt-2">
          {job.company}
          <span className="text-[var(--muted)]"> · </span>
          {job.title}
        </h1>
        <p className="page-lede mt-3">
          mock rewrite from your pasted resume + this JD. edit anything that sounds off — then apply on their site.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["resume", "resume"],
            ["cover", "cover letter"],
            ["checklist", "apply checklist"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="chip"
            data-active={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid flex-1 gap-6 lg:grid-cols-[1.45fr_0.85fr]">
        <div className="surface p-5 sm:p-6">
          {tab === "checklist" ? (
            <ol className="space-y-3">
              {application.docs.checklist.map((step, index) => (
                <li
                  key={step}
                  className="flex gap-3 rounded-2xl border border-[var(--line)] bg-[var(--ink-soft)]/60 p-4 text-sm leading-relaxed text-[rgba(238,241,246,0.8)]"
                >
                  <span className="font-display text-[var(--lime)]">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <textarea
              className="field min-h-[22rem] resize-y font-mono text-[0.9rem] leading-relaxed"
              value={
                tab === "resume"
                  ? application.docs.resume
                  : application.docs.coverLetter
              }
              onChange={(e) => {
                const next =
                  tab === "resume"
                    ? { ...application.docs, resume: e.target.value }
                    : { ...application.docs, coverLetter: e.target.value };
                updateApplicationDocs(jobId, next);
              }}
            />
          )}

          <div className="btn-row mt-5 flex flex-wrap gap-3">
            <button type="button" className="btn-ghost" onClick={copyActive}>
              {copied ? "copied ✓" : "copy"}
            </button>
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
              onClick={() => {
                if (application.status === "ready") {
                  updateApplicationStatus(jobId, "submitted");
                }
              }}
            >
              open company apply page
            </a>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="surface p-5 sm:p-6">
            <p className="font-display text-lg text-[var(--cream)]">why this match</p>
            <p className="mt-3 text-sm leading-relaxed text-[rgba(238,241,246,0.72)]">
              {job.matchWhy}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{job.snippet}</p>
            <ul className="mt-5 space-y-2.5 text-sm text-[rgba(238,241,246,0.75)]">
              {job.requirements.map((req) => (
                <li key={req} className="flex gap-2.5">
                  <span className="text-[var(--lime)]">•</span>
                  {req}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[1.35rem] border border-[var(--lime)]/18 bg-[var(--lime-soft)] p-5 sm:p-6">
            <p className="text-sm font-semibold text-[var(--lime)]">human apply only</p>
            <p className="mt-2 text-sm leading-relaxed text-[rgba(238,241,246,0.72)]">
              FirstOffer never auto-submits or bots LinkedIn Easy Apply. You hit send on {job.company}&apos;s careers page.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/stack" className="btn-ghost text-sm">
                keep swiping
              </Link>
              <Link href="/tracker" className="btn-ghost text-sm">
                tracker
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
