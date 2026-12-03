"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { updateResume, useAppState, useHasHydrated } from "@/lib/store";

const SAMPLE = `Liam A.
Computer Science · Expected 2027 · NYC / remote

EXPERIENCE
Campus Product Club — Product Lead
• Shipped an event RSVP tool used by 400+ students
• Ran weekly user interviews and prioritized a roadmap

Freelance — Web builds
• Built 3 React sites for local shops; averaged 95 Lighthouse

PROJECTS
StudySwap — marketplace for class notes
• Next.js + Postgres; 120 waitlist signups in 2 weeks

SKILLS
TypeScript, React, Python, SQL, Figma, writing that doesn't bore people`;

export default function ResumePage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [text, setText] = useState("");

  useEffect(() => {
    if (!hydrated) return;
    if (!state.profile) router.replace("/onboarding");
    else setText(state.profile.resumeText || "");
  }, [hydrated, state.profile, router]);

  if (!hydrated || !state.profile) {
    return (
      <AppShell showNav={false}>
        <p className="py-24 text-center text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell showNav={false}>
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col py-8">
        <p className="eyebrow">hey {state.profile.name.split(" ")[0]}</p>
        <h1 className="page-title mt-3">dump your resume</h1>
        <p className="page-lede mt-3">
          paste the messy google doc version. we&apos;ll remix it per job — no upload drama in this demo.
        </p>

        <textarea
          className="field mt-8 min-h-[18rem] resize-y font-mono text-[0.9rem] leading-relaxed"
          placeholder="paste resume text here…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => setText(SAMPLE)}
          >
            use sample resume
          </button>
          <Link
            href="/onboarding"
            className="text-sm text-[var(--muted)] underline-offset-4 hover:text-[var(--cream)] hover:underline"
          >
            edit preferences
          </Link>
        </div>

        <div className="mt-10 flex justify-end">
          <button
            type="button"
            className="btn-primary"
            disabled={text.trim().length < 40}
            onClick={() => {
              updateResume(text.trim());
              router.push("/stack");
            }}
          >
            build my stack →
          </button>
        </div>
      </div>
    </AppShell>
  );
}
