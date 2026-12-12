"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { HeroDeck } from "@/components/HeroDeck";
import { IconArrowRight, IconCheck } from "@/components/Icons";
import { PLAN_PERKS } from "@/components/Paywall";
import { PLAN_PRICE_LABEL } from "@/lib/entitlements";
import { PAYWALL_ON } from "@/lib/paywall";
import { useAppState, useHasHydrated } from "@/lib/store";
import { profileReady } from "@/lib/types";

const ROLES = [
  "Barista",
  "Cashier",
  "Server",
  "Shop floor",
  "Host",
  "Bakery counter",
  "Ice cream scooper",
  "Stocker",
  "Busser",
  "Dishwasher",
  "Grocery bagger",
  "Kitchen helper",
  "Bike courier",
  "Smoothie bar",
];

const STEPS = [
  {
    title: "Tell us where you are",
    body: "Your city and how far you’ll travel. That’s it. No CV upload, no long form.",
  },
  {
    title: "Swipe the jobs near you",
    body: "Real cafés, shops and restaurants that are hiring. Right to save, left to skip.",
  },
  {
    title: "Send a proper application",
    body: "We write a polite, formal email using only the experience that fits that job. You send it from your own inbox.",
  },
];

const PROMISES = [
  "Every card links to the real posting",
  "Pay is shown only when the employer lists it",
  "Nothing is ever sent without you pressing send",
];

const rise = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export default function HomePage() {
  const hydrated = useHasHydrated();
  const state = useAppState();
  const ready = hydrated && profileReady(state.profile);
  const paid = !PAYWALL_ON || (hydrated && state.billing.active);
  const startHref = ready ? "/stack" : "/account";
  const startLabel = ready ? (paid ? "Open my jobs" : "See the jobs near me") : "Find jobs near me";

  return (
    <AppShell
      showNav={ready}
      flush
      headerAction={
        <Link href={startHref} className="btn-text text-sm">
          {ready ? "Open the app" : "Get started"}
        </Link>
      }
    >
      {/* Hero */}
      <section className="hero-stage grid items-center gap-12 px-5 pb-16 pt-6 sm:px-8 sm:pt-12 lg:grid-cols-[1.15fr_1fr] lg:gap-8 lg:pb-24">
        <div>
          <motion.p className="eyebrow" variants={rise} initial="hidden" animate="show" custom={0}>
            For teens and first-timers
          </motion.p>
          <motion.h1
            className="mt-4 font-display text-[2.9rem] font-bold leading-[0.98] tracking-[-0.045em] text-[var(--ink)] sm:text-[4.1rem] lg:text-[4.6rem]"
            variants={rise}
            initial="hidden"
            animate="show"
            custom={1}
          >
            Your first job is{" "}
            <span className="underline-swoosh relative z-0 inline-block">
              around
              <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M3 14 C 50 4, 120 4, 197 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </svg>
            </span>{" "}
            <span className="display-em">the corner.</span>
          </motion.h1>
          <motion.p
            className="page-lede mt-6 text-[1.12rem]"
            variants={rise}
            initial="hidden"
            animate="show"
            custom={2}
          >
            Swipe through cafés, shops and restaurants hiring near you. Save the ones you
            like and firstoffer writes the application email for you.
          </motion.p>
          <motion.div
            className="btn-row mt-8 flex flex-wrap items-center gap-4"
            variants={rise}
            initial="hidden"
            animate="show"
            custom={3}
          >
            <Link href={startHref} className="btn-pop text-[1.02rem]">
              {startLabel}
              <IconArrowRight size={18} className="btn-arrow" />
            </Link>
            <p className="text-sm font-semibold text-[var(--muted)]">
              {PAYWALL_ON ? `${PLAN_PRICE_LABEL}/month · cancel anytime` : "Free · no card, no catch"}
            </p>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30, rotate: 3 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <HeroDeck />
        </motion.div>
      </section>

      {/* Roles marquee */}
      <section className="border-y border-[var(--line)] py-5" aria-label="Kinds of jobs">
        <div className="marquee">
          {[0, 1].map((copy) => (
            <div key={copy} className="marquee-track" aria-hidden={copy === 1 ? true : undefined}>
              {ROLES.map((role) => (
                <span key={role} className="role-tag">
                  {role}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-5 py-16 sm:px-8 sm:py-24">
        <p className="eyebrow">How it works</p>
        <h2 className="page-title mt-3 max-w-xl">
          From “I need a job” to <em>sent</em> in one sitting.
        </h2>
        <ol className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.title}
              className="relative"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="step-num">{i + 1}</span>
              <h3 className="mt-4 font-display text-[1.45rem] font-bold leading-tight">
                {step.title}
              </h3>
              <p className="mt-2 text-[0.98rem] leading-relaxed text-[var(--ink-soft)]">
                {step.body}
              </p>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* Pricing */}
      <section className="px-5 pb-16 sm:px-8 sm:pb-24">
        <div className="grid gap-10 rounded-[28px] border-[1.5px] border-[var(--ink)] bg-[var(--ink)] px-6 py-10 text-[var(--panel)] shadow-[0_6px_0_var(--ink-deep)] sm:px-10 sm:py-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p className="font-mono text-[0.74rem] uppercase tracking-[0.06em] text-[color-mix(in_srgb,var(--panel)_70%,transparent)]">
              {PAYWALL_ON ? "One plan" : "What it costs"}
            </p>
            {PAYWALL_ON ? (
              <p className="mt-3 font-display text-[4.5rem] font-bold leading-[0.9] tracking-[-0.05em] sm:text-[5.5rem]">
                {PLAN_PRICE_LABEL}
                <span className="ml-2 align-middle font-sans text-lg font-semibold tracking-normal text-[color-mix(in_srgb,var(--panel)_70%,transparent)]">
                  / month
                </span>
              </p>
            ) : (
              <p className="mt-3 font-display text-[4.5rem] font-bold leading-[0.9] tracking-[-0.05em] sm:text-[5.5rem]">
                Nothing.
              </p>
            )}
            <p className="mt-4 max-w-sm text-[1.02rem] leading-relaxed text-[color-mix(in_srgb,var(--panel)_82%,transparent)]">
              {PAYWALL_ON
                ? "Less than one hour of your first paycheck. Cancel from your account whenever you’ve landed the job."
                : "No card, no trial that runs out. Every job near you is open from the first swipe. Make an account only if you want your list on your phone and laptop too."}
            </p>
            <Link href={startHref} className="btn-pop mt-8 text-[1.02rem]">
              {startLabel}
              <IconArrowRight size={18} className="btn-arrow" />
            </Link>
          </div>
          <ul className="check-list">
            {PLAN_PERKS.map((perk) => (
              <li key={perk} className="text-[color-mix(in_srgb,var(--panel)_90%,transparent)]!">
                <IconCheck size={18} strokeWidth={2.6} className="text-[var(--pop)]!" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Promises */}
      <section className="px-5 pb-20 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {PROMISES.map((line) => (
            <p
              key={line}
              className="flex items-start gap-3 rounded-2xl border-[1.5px] border-[var(--line-strong)] bg-[var(--panel)] px-4 py-4 text-[0.97rem] font-semibold leading-snug"
            >
              <IconCheck size={18} strokeWidth={2.6} className="mt-0.5 shrink-0 text-[var(--pop-deep)]" />
              {line}
            </p>
          ))}
        </div>
        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-sm text-[var(--muted)]">
          <p>firstoffer · made for first jobs</p>
          <div className="flex gap-5">
            <Link href="/download" className="hover:text-[var(--ink)]">
              Get the app
            </Link>
            {PAYWALL_ON && (
              <Link href="/billing" className="hover:text-[var(--ink)]">
                Plan
              </Link>
            )}
            <Link href="/feedback" className="hover:text-[var(--ink)]">
              Feedback
            </Link>
          </div>
        </footer>
      </section>
    </AppShell>
  );
}
