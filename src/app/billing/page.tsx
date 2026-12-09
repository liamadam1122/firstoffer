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
      if (data.ended) {
        setBilling({ plan: "free", active: false });
        setNote("Stripe ended the plan.");
        return;
      }
      if (data.active === false) {
        setBilling({ plan: "free", active: false });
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
      <div className="mx-auto w-full max-w-lg py-6">
        <p className="eyebrow">upgrade</p>
        <h1 className="page-title mt-2">weekly or monthly</h1>
        <p className="page-lede mt-4">
          The first {FREE_BROWSE_CARDS} cards are free. A week is $4. A month is $12.
          Stripe takes the payment.
        </p>

        {canceled && (
          <p className="notice mt-6">Checkout was canceled. Nothing was charged.</p>
        )}
        {note && <p className="notice mt-6">{note}</p>}

        {active ? (
          <div className="surface mt-8 px-5 py-6">
            <p className="eyebrow">you’re in</p>
            <p className="mt-2 font-display text-2xl font-semibold text-[var(--ink)]">
              {state.billing.plan} plan is on
            </p>
            <p className="mt-3 text-sm text-[var(--muted)]">
              The rest of the jobs are open, and the saved list stays on this browser.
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
              {canceling ? "asking Stripe…" : "cancel the plan"}
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="surface px-5 py-5 text-sm leading-relaxed text-[var(--muted)]">
              <p className="font-semibold text-[var(--ink)]">free includes</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>the first {FREE_BROWSE_CARDS} cards</li>
                <li>the first {FREE_TRACKER_VISIBLE} saved jobs</li>
              </ul>
              <p className="mt-4 font-semibold text-[var(--ink)]">paid adds</p>
              <ul className="mt-3 list-inside list-disc space-y-1">
                <li>the rest of the jobs</li>
                <li>the full saved list</li>
              </ul>
              <p className="mt-4 text-xs">
                {PLAN_COPY.weekly.amountLabel} for a week. {PLAN_COPY.monthly.amountLabel} for
                a month. Both open the same rest of the jobs.
              </p>
            </div>

            <Paywall
              clientRef={state.clientRef}
              title="pay"
              body="Stripe takes the payment. If Stripe isn’t connected, the button says so and you stay on the free cards."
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
