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
    <AppShell showNav={false}>
      <section className="relative flex min-h-[calc(100vh-5.5rem)] flex-1 flex-col justify-center gap-12 py-8 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
        <div className="relative z-10 max-w-xl rise-in">
          <BrandMark size="hero" as="h1" />
          <p className="rise-in rise-in-delay-1 mt-6 text-[1.05rem] leading-relaxed text-[rgba(238,241,246,0.72)] sm:text-lg sm:leading-8">
            too lazy to start searching, and your mom won&apos;t shut up about it?
            swipe internships and first jobs — right-swipe unlocks tailored docs so you finish on the company site.
          </p>

          <div className="rise-in rise-in-delay-2 btn-row mt-9 flex flex-wrap items-center gap-3">
            <Link href="/onboarding" className="btn-primary">
              start swiping
            </Link>
            <Link href="/tracker" className="btn-ghost">
              open tracker
            </Link>
          </div>

          <p className="rise-in rise-in-delay-3 mt-7 text-sm text-[var(--muted)]">
            no LinkedIn bots. you apply on the real careers page.
          </p>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-sm shrink-0 rise-in rise-in-delay-2 lg:mx-0">
          <div className="overflow-hidden rounded-[1.6rem] border border-[var(--line)] bg-[var(--panel)] shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
            <div className="bg-gradient-to-br from-[#3d5a4a] via-[var(--panel)] to-[var(--panel)] px-6 pb-5 pt-6">
              <p className="eyebrow uppercase tracking-[0.16em]">internship</p>
              <p className="mt-2 font-display text-[1.75rem] font-bold text-[var(--cream)]">
                Stripe
              </p>
            </div>
            <div className="space-y-3 px-6 pb-6 pt-1">
              <p className="text-[1.05rem] font-semibold text-[var(--cream)]">
                Software Engineering Intern
              </p>
              <p className="text-sm text-[var(--muted)]">
                San Francisco · $9.2k–$10.5k / mo
              </p>
              <p className="text-sm leading-relaxed text-[rgba(238,241,246,0.72)]">
                You said you want real product impact + sharp eng culture.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs text-[var(--muted)]">
                  engineering
                </span>
                <span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs text-[var(--muted)]">
                  fintech
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 border-t border-[var(--line)] py-14 sm:py-16">
        <h2 className="page-title">how the weekend sprint works</h2>
        <p className="page-lede mt-3">three beats. no homework energy.</p>
        <ol className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {[
            {
              n: "01",
              title: "tell us the vibe",
              body: "name, where you wanna work, what you’re into. sixty seconds, max.",
            },
            {
              n: "02",
              title: "paste your resume",
              body: "one dump. we keep it local in this demo and remix it per role.",
            },
            {
              n: "03",
              title: "swipe → apply",
              body: "right swipe = tailored docs + checklist. left = never speak of it again.",
            },
          ].map((item) => (
            <li key={item.n} className="min-w-0">
              <p className="text-sm font-medium text-[var(--lime)]">{item.n}</p>
              <p className="mt-3 font-display text-xl text-[var(--cream)]">{item.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </AppShell>
  );
}
