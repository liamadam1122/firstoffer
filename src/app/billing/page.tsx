"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Paywall } from "@/components/Paywall";
import { useStripeBilling } from "@/lib/billing-sync";
import {
  FREE_BROWSE_CARDS,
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
        body: JSON.stringify({
          sessionId: state.billing.sessionId,
          clientRef: state.clientRef,
        }),
      });
      const data = (await res.json()) as {
        configured?: boolean;
        active?: boolean;
        ended?: boolean;
        error?: string;
      };
      if (!data.configured) {
        setBilling({ plan: "free", active: false });
        setNote("Stripe isn’t connected, so nothing was charged.");
        return;
      }
      if (data.ended || data.active === false) {
        setBilling({ plan: "free", active: false });
        setNote(data.ended ? "Stripe ended the plan." : null);
        return;
      }
      setNote(data.error || "Stripe still shows the plan as active.");
    } catch {
      setNote("I couldn’t reach Stripe.");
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
      <div className="mx-auto w-full max-w-lg py-8">
        <p className="eyebrow">FirstOffer</p>
        <h1 className="page-title mt-2">€5 a month</h1>
        <p className="page-lede mt-4">
          The first {FREE_BROWSE_CARDS} cards are free. {PLAN_COPY.monthly.amountLabel}{" "}
          opens the rest of the jobs and the full saved list. Stripe takes the card.
        </p>

        {canceled && (
          <p className="notice mt-6">Checkout was canceled. Nothing was charged.</p>
        )}
        {note && <p className="notice mt-6">{note}</p>}

        {active ? (
          <div className="surface mt-8 px-6 py-7">
            <p className="eyebrow">you’re in</p>
            <p className="mt-2 font-display text-3xl font-semibold text-[var(--ink)]">
              {PLAN_COPY.monthly.amountLabel}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              The rest of the jobs are open, and the saved list stays with your account.
            </p>
            <Link href="/stack" className="btn-primary mt-7 inline-flex">
              back to swipe
            </Link>
            <button
              type="button"
              className="btn-ghost mt-3 w-full"
              onClick={() => void cancelPlan()}
              disabled={canceling}
            >
              {canceling ? "asking Stripe…" : "cancel the plan"}
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="surface px-6 py-6">
              <p className="font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--ink)]">
                €5
                <span className="ml-2 text-lg font-medium text-[var(--muted)]">/ month</span>
              </p>
              <ul className="mt-5 space-y-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                <li>free: first {FREE_BROWSE_CARDS} cards, {FREE_TRACKER_VISIBLE} saved</li>
                <li>paid: the rest of the jobs near you</li>
                <li>paid: the full saved list</li>
              </ul>
            </div>

            <Paywall
              clientRef={state.clientRef}
              title="pay with card"
              body="Stripe opens a secure card page. Use dad’s card there — it never sits in FirstOffer."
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
