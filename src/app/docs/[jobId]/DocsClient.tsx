"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { getJobById } from "@/data/jobs";
import {
  updateApplicationDocs,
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
  const [copyError, setCopyError] = useState(false);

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
          <p className="page-title">nothing here yet</p>
          <p className="page-lede mt-3">Swipe this one right on the jobs screen first.</p>
          <button
            type="button"
            className="btn-primary mt-6 w-fit"
            onClick={() => router.push("/stack")}
          >
            back to the jobs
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
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(activeText);
    } catch {
      const area = document.createElement("textarea");
      area.value = activeText;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "0";
      area.style.top = "0";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      if (!ok) {
        setCopyError(true);
        return;
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <AppShell>
      <div className="mb-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="eyebrow">note for</p>
          <h1 className="page-title mt-2">
            {job.company}
            <span className="block text-[1.15rem] font-medium tracking-normal text-[var(--muted)] sm:text-[1.25rem]">
              {job.title}
            </span>
          </h1>
        </div>
        <p className="page-lede lg:justify-self-end lg:text-right">
          This is what you wrote. Change anything that doesn’t sound like you. The posting is linked if you want to apply there.
          {job?.sourceUrl ? (
            <>
              {" "}
              <a
                href={job.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--pop)] underline-offset-2 hover:underline"
              >
                posting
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
            className={`-mb-px border-b-2 px-1 pb-2 text-sm transition ${
              tab === id
                ? "border-[var(--pop)] font-semibold text-[var(--ink)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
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
            <ol className="divide-y divide-[var(--line)] overflow-hidden rounded-[var(--radius)] border border-[var(--line)]">
              {application.docs.checklist.map((step, index) => (
                <li
                  key={step}
                  className="flex gap-4 px-4 py-4 text-sm leading-relaxed text-[var(--ink-soft)]"
                >
                  <span className="font-display text-[var(--pop)]">{index + 1}</span>
                  <span>
                    {/send it on their site/i.test(step)
                      ? "Send the note from the email tab if it sounds like you."
                      : step}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <textarea
              className="field min-h-[22rem] resize-y rounded-none font-mono text-[0.9rem] leading-relaxed"
              placeholder="You haven’t written this yet."
              value={
                tab === "resume"
                  ? application.docs.resume ||
                    [state.profile?.resumeText, state.profile?.hobbies].filter(Boolean).join("\n\n")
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
            {copyError && (
              <p className="notice w-full">Couldn’t copy that. Select the text and copy it yourself.</p>
            )}
            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              open the posting
            </a>
          </div>
        </div>

        <aside className="space-y-8 lg:border-l lg:border-[var(--line)] lg:pl-8">
          <div>
            <p className="font-display text-xl font-semibold text-[var(--ink)]">why this one</p>
            {job.matchWhy ? (
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-soft)]">
                {job.matchWhy}
              </p>
            ) : null}
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{job.snippet}</p>
              <ul className="mt-5 space-y-2 text-sm text-[var(--ink-soft)]">
              {job.requirements.filter((req) => !/posting has the details/i.test(req)).map((req) => (
                <li key={req} className="flex gap-2">
                  <span className="text-[var(--pop)]">–</span>
                  {req}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">when you apply</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Apply on the posting. Send the note from the email tab if you want it to go from here.
            </p>
            <div className="mt-4 flex flex-wrap gap-4">
              <Link href="/stack" className="btn-text text-sm">
                back to the jobs
              </Link>
              <Link href="/tracker" className="btn-text text-sm">
                saved
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
