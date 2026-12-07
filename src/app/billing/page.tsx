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
        <h1 className="page-title mt-2">weekly or monthly</h1>
        <p className="page-lede mt-4">
          a few cards, a short nearby preview, and three doc unlocks a day are free.
          weekly or monthly opens a wider nearby scan, more applies, and the full tracker.
        </p>

        {canceled && (
          <p className="notice mt-6">checkout canceled — nothing was charged.</p>
        )}

        {active ? (
          <div className="surface mt-8 px-5 py-6">
            <p className="eyebrow">you’re in</p>
            <p className="mt-2 font-display text-2xl font-semibold text-[var(--ink)]">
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
            <div className="surface px-5 py-5 text-sm leading-relaxed text-[var(--muted)]">
              <p className="font-semibold text-[var(--ink)]">free includes</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>Greenhouse, Lever, and Remotive cards</li>
                <li>{FREE_DAILY_UNLOCKS} doc unlocks / day</li>
                <li>{FREE_NEARBY_PREVIEW} nearby preview cards</li>
                <li>{FREE_TRACKER_VISIBLE} tracker rows</li>
              </ul>
              <p className="mt-4 font-semibold text-[var(--ink)]">paid adds</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>full nearby scan with your location</li>
                <li>more daily applies and doc unlocks</li>
                <li>full tracker and checklists</li>
              </ul>
              <p className="mt-4 text-xs">
                {PLAN_COPY.weekly.amountLabel} if this week’s tight · {PLAN_COPY.monthly.amountLabel}{" "}
                if you’re in it longer (cheaper).
              </p>
            </div>

            <Paywall
              clientRef={state.clientRef}
              title="checkout"
              body="Stripe takes the payment. If Stripe isn’t connected, the button says so and this browser stays on the free plan."
              perks={false}
              showBillingLink={false}
            />
          </div>
        )}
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
