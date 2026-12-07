"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Paywall } from "@/components/Paywall";
import { useStripeBilling } from "@/lib/billing-sync";
import {
  FREE_TRACKER_VISIBLE,
  PLAN_COPY,
} from "@/lib/entitlements";
import { fetchRetry } from "@/lib/net";
import { setBilling, useAppState, useHasHydrated } from "@/lib/store";

function BillingInner() {
  const hydrated = useHasHydrated();
  const billingReady = useStripeBilling();
  const state = useAppState();
  const params = useSearchParams();
  const canceled = params.get("canceled") === "1";
  const [note, setNote] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);
  const lock = useRef(false);

  async function cancelPlan() {
    if (lock.current) return;
    lock.current = true;
    setCanceling(true);
    setNote(null);
    try {
      const res = await fetchRetry("/api/billing/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: state.billing.sessionId }),
      });
      const data = (await res.json()) as {
        configured?: boolean;
        active?: boolean;
        ended?: boolean;
        error?: string;
      };
      if (!data.configured) {
        setBilling({ plan: "free", active: false });
        setNote("Stripe isn’t connected.");
        return;
      }
      if (data.ended) {
        setBilling({ plan: "free", active: false });
        setNote("Stripe ended it.");
        return;
      }
      if (data.active === false) {
        setBilling({ plan: "free", active: false });
        return;
      }
      setNote(data.error || "Stripe still shows it as active.");
    } catch {
      setNote("Couldn’t reach Stripe.");
    } finally {
      lock.current = false;
      setCanceling(false);
    }
  }

  if (!hydrated || !billingReady) {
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
          the first cards are free. weekly is $4. monthly is $12. Stripe takes the
          payment.
        </p>

        {canceled && (
          <p className="notice mt-6">checkout canceled — nothing was charged.</p>
        )}
        {note && <p className="notice mt-6">{note}</p>}

        {active ? (
          <div className="surface mt-8 px-5 py-6">
            <p className="eyebrow">you’re in</p>
            <p className="mt-2 font-display text-2xl font-semibold text-[var(--ink)]">
              {state.billing.plan} plan active
            </p>
            <p className="mt-3 text-sm text-[var(--muted)]">
              the rest of the deck is open, and the saved list stays with you.
            </p>
            <Link href="/stack" className="btn-primary mt-6 inline-flex">
              back to swipe
            </Link>
            <button
              type="button"
              className="btn-ghost mt-3"
              onClick={() => void cancelPlan()}
              disabled={canceling}
            >
              {canceling ? "asking Stripe…" : "cancel"}
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="surface px-5 py-5 text-sm leading-relaxed text-[var(--muted)]">
              <p className="font-semibold text-[var(--ink)]">free includes</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>the first cards in your city</li>
                <li>{FREE_TRACKER_VISIBLE} saved jobs</li>
              </ul>
              <p className="mt-4 font-semibold text-[var(--ink)]">paid adds</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>the rest of the deck</li>
                <li>the full saved list</li>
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
