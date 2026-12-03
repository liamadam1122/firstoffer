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
      <section className="relative flex min-h-[calc(100vh-5.5rem)] flex-1 flex-col justify-center overflow-hidden py-4">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />

        <div className="pointer-events-none absolute inset-y-0 right-[-8%] hidden w-[52%] lg:block">
          <div className="absolute inset-0 rotate-3 rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-[var(--lime)]/25 via-[#1a2030] to-[var(--cyan)]/20 shadow-[0_40px_120px_rgba(0,0,0,0.55)]" />
          <div className="absolute inset-8 -rotate-2 overflow-hidden rounded-[2rem] border border-white/10 bg-[var(--panel)]">
            <div className="h-36 bg-gradient-to-br from-[#ff6b4a] via-[#1a2030] to-transparent p-6">
              <p className="text-xs uppercase tracking-[0.22em] text-white/60">internship</p>
              <p className="mt-2 font-display text-3xl font-bold text-white">Stripe</p>
            </div>
            <div className="space-y-3 p-6">
              <p className="text-lg font-semibold text-white">Software Engineering Intern</p>
              <p className="text-sm text-white/55">San Francisco · $9.2k–$10.5k / mo</p>
              <p className="text-sm leading-relaxed text-white/75">
                You said you want real product impact + sharp eng culture.
              </p>
              <div className="flex gap-2 pt-2">
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/60">
                  engineering
                </span>
                <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/60">
                  fintech
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl rise-in">
          <BrandMark size="hero" as="h1" />
          <p className="rise-in rise-in-delay-1 mt-5 text-lg leading-relaxed text-white/75 sm:text-xl">
            too lazy to start searching, and your mom won&apos;t shut up about it?
            swipe internships and first jobs — right-swipe unlocks tailored docs so you finish on the company site.
          </p>

          <div className="rise-in rise-in-delay-2 mt-8 flex flex-wrap items-center gap-3">
            <Link href="/onboarding" className="btn-primary">
              start swiping
            </Link>
            <Link href="/tracker" className="btn-ghost">
              open tracker
            </Link>
          </div>

          <p className="rise-in rise-in-delay-3 mt-8 text-sm text-white/45">
            no LinkedIn bots. you apply on the real careers page.
          </p>
        </div>
      </section>

      <section className="relative z-10 border-t border-white/10 py-14">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
          how the weekend sprint works
        </h2>
        <p className="mt-2 max-w-xl text-white/55">
          three beats. no homework energy.
        </p>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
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
              <p className="font-display text-sm tracking-[0.2em] text-[var(--lime)]">
                {item.n}
              </p>
              <p className="mt-2 font-display text-xl text-white">{item.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </AppShell>
  );
}
