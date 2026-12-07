"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { BrandMark } from "@/components/BrandMark";
import { useAppState, useHasHydrated } from "@/lib/store";

function SampleCard() {
  return (
    <article className="sample-card">
      <div className="sample-card-top">
        <p className="eyebrow">internship</p>
        <p className="mt-1 font-display text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
          Figma
        </p>
      </div>
      <div className="space-y-3 px-6 py-5">
        <p className="text-lg font-semibold leading-snug text-[var(--ink)]">
          Software Engineer Intern (Summer 2027)
        </p>
        <p className="text-sm text-[var(--muted)]">San Francisco / New York · $55 USD</p>
        <p className="max-w-sm text-sm leading-relaxed text-[var(--ink-soft)]">
          Software engineering intern on Figma’s Greenhouse board.
        </p>
        <div className="flex gap-2 pt-1 text-xs text-[var(--muted)]">
          <span className="rounded-full border border-[var(--line)] px-2.5 py-0.5">
            engineering
          </span>
          <span className="rounded-full border border-[var(--line)] px-2.5 py-0.5">
            internship
          </span>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();

  useEffect(() => {
    if (!hydrated) return;
    if (state.profile?.resumeText) router.replace("/stack");
    else if (state.profile) router.replace("/resume");
  }, [hydrated, state.profile, router]);

  return (
    <AppShell showNav={false} bleed>
      <section className="relative isolate overflow-hidden">
        <div className="relative z-10 mx-auto grid w-full max-w-6xl lg:min-h-[calc(100vh-5.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-16">
          <div className="flex flex-col justify-center py-8 lg:py-16">
            <BrandMark size="hero" as="h1" />
            <p className="mt-7 max-w-[28rem] text-[1.12rem] leading-8 text-[var(--ink-soft)]">
              too lazy to start searching, and your mom won&apos;t shut up about it?
              internships, first jobs, and nearby places that asked for help. swipe
              them, then apply on their site.
            </p>
            <div className="btn-row mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/onboarding" className="btn-primary">
                start swiping
              </Link>
              <Link href="/tracker" className="btn-text">
                already tracking apps?
              </Link>
            </div>
            <p className="mt-8 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
              free includes a few cards and a short nearby preview. $4/week or $12/month
              opens the full nearby scan, more applies, and the tracker.
            </p>
            <div className="mt-10 lg:hidden">
              <SampleCard />
            </div>
          </div>

          <div className="relative hidden py-16 lg:block">
            <SampleCard />
          </div>
        </div>
      </section>

      <section className="relative z-10 border-t border-[var(--line)]">
        <div className="mx-auto w-full max-w-6xl py-16 sm:py-24">
          <h2 className="page-title">paste, swipe, apply</h2>
          <div className="mt-12 grid gap-12 sm:grid-cols-3 sm:gap-10">
            <div className="border-t border-[var(--line-strong)] pt-5">
              <h3 className="font-display text-[1.7rem] font-semibold text-[var(--ink)]">
                paste
              </h3>
              <p className="mt-3 max-w-xs text-[1.02rem] leading-relaxed text-[var(--ink-soft)]">
                Your resume stays in this browser. One box, then the stack.
              </p>
            </div>
            <div className="border-t border-[var(--line-strong)] pt-5">
              <h3 className="font-display text-[1.7rem] font-semibold text-[var(--ink)]">
                swipe
              </h3>
              <p className="mt-3 max-w-xs text-[1.02rem] leading-relaxed text-[var(--ink-soft)]">
                Internships and first jobs from public boards. Skip a card, or unlock
                a resume, cover letter, and checklist.
              </p>
            </div>
            <div className="border-t border-[var(--line-strong)] pt-5">
              <h3 className="font-display text-[1.7rem] font-semibold text-[var(--ink)]">
                apply
              </h3>
              <p className="mt-3 max-w-xs text-[1.02rem] leading-relaxed text-[var(--ink-soft)]">
                You send it on their site. Nearby help, the tracker, and weekly or
                monthly are in the menu after setup.
              </p>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
