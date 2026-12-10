"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { clearResumeDraft, readResumeDraft, writeResumeDraft } from "@/lib/draft";
import { updateResume, useAppState, useHasHydrated } from "@/lib/store";

export default function ResumePage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [text, setText] = useState("");
  const [seeded, setSeeded] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    if (!hydrated || seeded) return;
    if (!state.profile) {
      router.replace("/account");
      return;
    }
    const draft = readResumeDraft();
    setText(draft != null ? draft : state.profile.resumeText || "");
    setSeeded(true);
  }, [hydrated, seeded, state.profile, router]);

  useEffect(() => {
    if (!seeded) return;
    writeResumeDraft(text);
  }, [seeded, text]);

  if (!hydrated || !state.profile) {
    return (
      <AppShell showNav={false}>
        <p className="py-24 text-[var(--muted)]">Loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell showNav={false}>
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col py-8 sm:ml-0">
        <p className="text-base font-semibold text-[var(--ink)]">
          Hey {state.profile.name.split(" ")[0]}
        </p>
        <h1 className="page-title mt-3">Paste what you’ve done</h1>
        <p className="page-lede mt-4">
          The messy version is fine. We pick out what fits each job.
        </p>

        <textarea
          className="field mt-8 min-h-[18rem] resize-y font-mono text-[0.9rem] leading-relaxed"
          placeholder="Paste it here…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Link href="/account" className="btn-text text-sm">
            Edit account
          </Link>
        </div>

        <div className="mt-10 flex justify-end">
          <button
            type="button"
            className="btn-primary"
            disabled={text.trim().length < 40}
            onClick={() => {
              if (lock.current) return;
              if (text.trim().length < 40) return;
              lock.current = true;
              const saved = updateResume(text);
              if (!saved) {
                lock.current = false;
                return;
              }
              clearResumeDraft();
              router.push("/stack");
            }}
          >
            See the jobs
          </button>
        </div>
      </div>
    </AppShell>
  );
}
