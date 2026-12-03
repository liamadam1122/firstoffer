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
        <p className="py-20 text-center text-white/50">loading docs…</p>
      </AppShell>
    );
  }

  if (!job || !application) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="font-display text-2xl">no docs for this role yet</p>
          <p className="mt-2 text-white/55">right-swipe it on the stack first.</p>
          <button
            type="button"
            className="btn-primary mt-5"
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
      <div className="mb-5">
        <p className="text-sm text-[var(--cyan)]">tailored for</p>
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          {job.company} · {job.title}
        </h1>
        <p className="mt-2 text-sm text-white/55">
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

      <div className="mt-5 grid flex-1 gap-5 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-[1.5rem] border border-white/10 bg-[var(--panel)] p-4 sm:p-5">
          {tab === "checklist" ? (
            <ol className="space-y-3">
              {application.docs.checklist.map((step, index) => (
                <li
                  key={step}
                  className="flex gap-3 rounded-2xl border border-white/8 bg-black/20 p-3 text-sm leading-relaxed text-white/80"
                >
                  <span className="font-display text-[var(--lime)]">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <textarea
              className="field min-h-[22rem] resize-y font-mono text-sm leading-relaxed"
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

          <div className="mt-4 flex flex-wrap gap-3">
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
          <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
            <p className="font-display text-lg text-white">why this match</p>
            <p className="mt-2 text-sm leading-relaxed text-white/65">{job.matchWhy}</p>
            <p className="mt-3 text-sm text-white/50">{job.snippet}</p>
            <ul className="mt-4 space-y-2 text-sm text-white/70">
              {job.requirements.map((req) => (
                <li key={req} className="flex gap-2">
                  <span className="text-[var(--lime)]">•</span>
                  {req}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[1.5rem] border border-[var(--lime)]/20 bg-[var(--lime)]/5 p-5">
            <p className="text-sm font-semibold text-[var(--lime)]">human apply only</p>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              FirstOffer never auto-submits or bots LinkedIn Easy Apply. You hit send on {job.company}&apos;s careers page.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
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
