"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { Paywall } from "@/components/Paywall";
import {
  FREE_DAILY_UNLOCKS,
  FREE_NEARBY_PREVIEW,
  FREE_TRACKER_VISIBLE,
  PAID_NEARBY_RADIUS_KM,
  PLAN_COPY,
} from "@/lib/entitlements";
import { useAppState, useHasHydrated } from "@/lib/store";

function BillingInner() {
  const hydrated = useHasHydrated();
  const state = useAppState();
  const params = useSearchParams();
  const canceled = params.get("canceled") === "1";

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">loading billing…</p>
      </AppShell>
    );
  }

  const active = state.billing.active;

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-lg py-6">
        <p className="eyebrow">upgrade</p>
        <h1 className="page-title mt-2">pay for the part that gets you unstuck</h1>
        <p className="page-lede mt-4">
          free is enough to see we’re honest and swipe a few real cards. paid is for when
          you’re already looking at a nearby ask or burning unlocks — wider scan, more
          applies, full tracker. not premium AI vibes.
        </p>

        {canceled && (
          <p className="mt-6 border border-[var(--line)] px-4 py-3 text-sm text-[var(--muted)]">
            checkout canceled — nothing was charged.
          </p>
        )}

        {active ? (
          <div className="mt-8 border border-[var(--line-strong)] px-5 py-6">
            <p className="eyebrow">you’re in</p>
            <p className="mt-2 font-display text-2xl text-[var(--cream)]">
              {state.billing.plan} plan active
            </p>
            <p className="mt-3 text-sm text-[var(--muted)]">
              nearby up to {PAID_NEARBY_RADIUS_KM} km · unlocks uncapped here · full tracker
            </p>
            <Link href="/stack" className="btn-primary mt-6 inline-flex">
              back to stack
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="border border-[var(--line)] px-5 py-5 text-sm leading-relaxed text-[var(--muted)]">
              <p className="font-medium text-[var(--cream)]">free includes</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>browse real Greenhouse / Lever / Remotive cards</li>
                <li>{FREE_DAILY_UNLOCKS} doc unlocks / day</li>
                <li>{FREE_NEARBY_PREVIEW} nearby preview cards</li>
                <li>{FREE_TRACKER_VISIBLE} tracker rows</li>
              </ul>
              <p className="mt-4 font-medium text-[var(--cream)]">paid adds</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>full nearby “openly asked for help” scan with location</li>
                <li>more daily applies / doc unlocks</li>
                <li>full save + tracker + checklist follow-through</li>
              </ul>
              <p className="mt-4 text-xs">
                {PLAN_COPY.weekly.amountLabel} if this week’s tight · {PLAN_COPY.monthly.amountLabel}{" "}
                if you’re in it longer (cheaper).
              </p>
            </div>

            <Paywall
              clientRef={state.clientRef}
              title="unlock the useful bits"
              body="Stripe Checkout — weekly or monthly. if keys aren’t set, the buttons say so. we never invent a successful charge."
            />
          </div>
        )}

        <div className="mt-10 space-y-3 text-sm text-[var(--muted)]">
          <p>Stripe env vars:</p>
          <ul className="list-inside list-disc space-y-1 font-mono text-xs text-[rgba(236,238,242,0.7)]">
            <li>STRIPE_SECRET_KEY</li>
            <li>STRIPE_PRICE_WEEKLY</li>
            <li>STRIPE_PRICE_MONTHLY</li>
            <li>STRIPE_WEBHOOK_SECRET</li>
            <li>APP_URL</li>
            <li>ADZUNA_APP_ID / ADZUNA_APP_KEY (optional live nearby)</li>
          </ul>
        </div>
      </div>
    </AppShell>
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <p className="py-24 text-[var(--muted)]">loading billing…</p>
        </AppShell>
      }
    >
      <BillingInner />
    </Suspense>
  );
}
