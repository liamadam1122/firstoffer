"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { BrandMark } from "@/components/BrandMark";
import { useAppState, useHasHydrated } from "@/lib/store";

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
      <section className="relative isolate min-h-[calc(100vh-5.25rem)] overflow-hidden">
        <div className="relative z-10 grid min-h-[calc(100vh-5.25rem)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="flex flex-col justify-center bg-[var(--ink)] py-10 mark-in lg:pr-10">
            <BrandMark size="hero" as="h1" />
            <p className="mt-6 max-w-[26rem] text-[1.08rem] leading-7 text-[rgba(236,238,242,0.74)] sm:text-[1.12rem] sm:leading-8">
              too lazy to start searching, and your mom won&apos;t shut up about it?
              swipe real openings — internships, first jobs, nearby places that actually
              asked for help. we don&apos;t invent jobs or pay.
            </p>
            <div className="btn-row mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href="/onboarding" className="btn-primary">
                start swiping
              </Link>
              <Link href="/tracker" className="btn-text">
                already tracking apps?
              </Link>
            </div>
            <p className="mt-8 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
              free: browse a few real cards + a tiny nearby preview. paid weekly / monthly
              unlocks the full nearby scan, more applies, and your tracker when you&apos;re
              already hooked — not on first paint.
            </p>

            <div className="mt-10 border border-[var(--line-strong)] bg-[var(--panel)] lg:hidden">
              <div className="border-b border-[var(--line)] bg-[#24352c] px-5 py-5">
                <p className="eyebrow">real posting</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-[var(--cream)]">
                  Figma
                </p>
              </div>
              <div className="space-y-2 px-5 py-5">
                <p className="font-medium text-[var(--cream)]">
                  Software Engineer Intern (Summer 2027)
                </p>
                <p className="text-sm text-[var(--muted)]">
                  SF / NYC · $55 USD (as posted)
                </p>
                <p className="text-sm leading-relaxed text-[rgba(236,238,242,0.72)]">
                  pulled from Figma&apos;s Greenhouse board. if pay isn&apos;t on the JD, we
                  leave it blank.
                </p>
              </div>
            </div>
          </div>

          <div
            aria-hidden
            className="relative hidden overflow-hidden border-l border-[var(--line)] bg-[#141b26] lg:block plane-in"
          >
            <div className="absolute inset-6 border border-[var(--line-strong)] bg-[var(--panel)] xl:inset-10">
              <div className="h-[34%] bg-[linear-gradient(140deg,#355244_0%,#1a212e_78%)] px-7 pt-8">
                <p className="eyebrow">real posting · Greenhouse</p>
                <p className="mt-2 font-display text-4xl font-extrabold text-[var(--cream)]">
                  Figma
                </p>
              </div>
              <div className="space-y-3 px-7 py-6">
                <p className="text-lg font-medium text-[var(--cream)]">
                  Software Engineer Intern (Summer 2027)
                </p>
                <p className="text-sm text-[var(--muted)]">
                  San Francisco / New York · $55 USD (as posted)
                </p>
                <p className="max-w-sm text-sm leading-relaxed text-[rgba(236,238,242,0.72)]">
                  one of the live cards in the stack. source URL on every card. no fantasy
                  Shopify $140k filler.
                </p>
                <div className="flex gap-2 pt-2 text-xs text-[var(--muted)]">
                  <span className="border border-[var(--line)] px-2 py-0.5">engineering</span>
                  <span className="border border-[var(--line)] px-2 py-0.5">internship</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-5xl border-t border-[var(--line)] py-16 sm:py-20">
        <div className="max-w-lg">
          <h2 className="page-title">what you actually get</h2>
          <p className="page-lede mt-4">
            dump a resume once, swipe real boards, leave with docs + a checklist, apply on
            their site yourself. nearby help uses your location for places that asked
            openly — not scraped LinkedIn bots.
          </p>
        </div>

        <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <p className="font-display text-sm text-[var(--lime)]">01</p>
            <p className="mt-3 font-display text-2xl text-[var(--cream)]">honesty first</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              every card has a source link. pay only when the posting states it.
            </p>
          </div>
          <div className="sm:col-span-4 sm:mt-8">
            <p className="font-display text-sm text-[var(--lime)]">02</p>
            <p className="mt-3 font-display text-2xl text-[var(--cream)]">nearby help</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              share location → see local open asks. free gets a peek; paid opens the radius.
            </p>
          </div>
          <div className="sm:col-span-4 sm:mt-16">
            <p className="font-display text-sm text-[var(--lime)]">03</p>
            <p className="mt-3 font-display text-2xl text-[var(--cream)]">pay when hooked</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              $4/week or $12/month after you hit free limits — for more unlocks, full
              nearby, and tracker.
            </p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
