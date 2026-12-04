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

  const job = state.jobCatalog[jobId] || getJobById(jobId);
  const application = useMemo(
    () => state.applications.find((a) => a.jobId === jobId),
    [state.applications, jobId],
  );

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">loading docs…</p>
      </AppShell>
    );
  }

  if (!job || !application) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col justify-center">
          <p className="page-title">no docs yet</p>
          <p className="page-lede mt-3">right-swipe this role on the stack first.</p>
          <button
            type="button"
            className="btn-primary mt-6 w-fit"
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
      <div className="mb-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="eyebrow">docs for</p>
          <h1 className="page-title mt-2">
            {job.company}
            <span className="block text-[1.15rem] font-medium tracking-normal text-[var(--muted)] sm:text-[1.25rem]">
              {job.title}
            </span>
          </h1>
        </div>
        <p className="page-lede lg:justify-self-end lg:text-right">
          rough rewrite from your resume + this posting. fix anything weird, then apply on their site.
          {job?.sourceUrl ? (
            <>
              {" "}
              <a
                href={job.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--lime)] underline-offset-2 hover:underline"
              >
                source
              </a>
            </>
          ) : null}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[var(--line)] pb-4">
        {(
          [
            ["resume", "resume"],
            ["cover", "cover letter"],
            ["checklist", "checklist"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`px-1 pb-1 text-sm transition ${
              tab === id
                ? "text-[var(--lime)]"
                : "text-[var(--muted)] hover:text-[var(--cream)]"
            }`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid flex-1 gap-8 lg:grid-cols-[1.45fr_0.85fr]">
        <div>
          {tab === "checklist" ? (
            <ol className="space-y-0 divide-y divide-[var(--line)] border border-[var(--line)]">
              {application.docs.checklist.map((step, index) => (
                <li
                  key={step}
                  className="flex gap-4 px-4 py-4 text-sm leading-relaxed text-[rgba(236,238,242,0.82)]"
                >
                  <span className="font-display text-[var(--lime)]">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <textarea
              className="field min-h-[22rem] resize-y rounded-none font-mono text-[0.9rem] leading-relaxed"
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
              {copied ? "copied" : "copy"}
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
              open {job.company} careers
            </a>
          </div>
        </div>

        <aside className="space-y-8 lg:border-l lg:border-[var(--line)] lg:pl-8">
          <div>
            <p className="font-display text-xl text-[var(--cream)]">why it matched</p>
            <p className="mt-3 text-sm leading-relaxed text-[rgba(236,238,242,0.72)]">
              {job.matchWhy}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{job.snippet}</p>
            <ul className="mt-5 space-y-2 text-sm text-[rgba(236,238,242,0.75)]">
              {job.requirements.map((req) => (
                <li key={req} className="flex gap-2">
                  <span className="text-[var(--lime)]">–</span>
                  {req}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-medium text-[var(--cream)]">you submit</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              firstoffer never auto-applies or bots LinkedIn. open their careers page and send it yourself.
            </p>
            <div className="mt-4 flex flex-wrap gap-4">
              <Link href="/stack" className="btn-text text-sm">
                keep swiping
              </Link>
              <Link href="/tracker" className="btn-text text-sm">
                tracker
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
