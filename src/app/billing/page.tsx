"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Paywall } from "@/components/Paywall";
import { AccountCard } from "@/components/auth/AccountCard";
import { useStripeBilling } from "@/lib/billing-sync";
import { PLAN_COPY, PLAN_PRICE_LABEL } from "@/lib/entitlements";
import { fetchRetry } from "@/lib/net";
import { PAYWALL_ON } from "@/lib/paywall";
import { readAppState, setBilling, useAppState, useHasHydrated } from "@/lib/store";

function formatDay(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function BillingInner() {
  const hydrated = useHasHydrated();
  const billingReady = useStripeBilling();
  const state = useAppState();
  const params = useSearchParams();
  const canceled = params.get("canceled") === "1";
  const [note, setNote] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [opening, setOpening] = useState(false);
  const lock = useRef(false);

  async function openPortal() {
    if (lock.current) return;
    lock.current = true;
    setOpening(true);
    setNote(null);
    try {
      const res = await fetchRetry("/api/billing/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (data.url) {
        window.location.assign(data.url);
        return;
      }
      setNote(data.error || "Stripe didn’t open the billing page. Try again in a minute.");
    } catch {
      setNote("Couldn’t reach Stripe. Check your connection and try again.");
    } finally {
      lock.current = false;
      setOpening(false);
    }
  }

  async function cancelPlan() {
    if (lock.current) return;
    lock.current = true;
    setCanceling(true);
    setNote(null);
    try {
      const res = await fetchRetry("/api/billing/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = (await res.json()) as {
        configured?: boolean;
        active?: boolean;
        ended?: boolean;
        endsAt?: number | null;
        error?: string;
      };
      if (!data.configured) {
        setBilling({ plan: "free", active: false });
        setNote("Payments aren’t switched on, so nothing was charged.");
        return;
      }
      if (data.active && typeof data.endsAt === "number") {
        const current = readAppState().billing;
        setBilling({ ...current, endsAt: data.endsAt });
        return;
      }
      if (data.ended) {
        setBilling({ plan: "free", active: false });
        setNote("Your plan is canceled. You won’t be charged again.");
        return;
      }
      if (data.active === false) {
        setBilling({ plan: "free", active: false });
        return;
      }
      setNote(data.error || "Stripe still shows the plan as active. Try again in a minute.");
    } catch {
      setNote("Couldn’t reach Stripe. Check your connection and try again.");
    } finally {
      lock.current = false;
      setCanceling(false);
    }
  }

  if (!hydrated || !billingReady) {
    return (
      <AppShell>
        <p className="loading-line py-24" role="status">
          <span className="loading-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          Checking your plan…
        </p>
      </AppShell>
    );
  }

  const active = state.billing.active;
  const dev = active && state.billing.dev === true;
  const endsAt = active && !dev ? state.billing.endsAt : undefined;

  // Free for everyone. Only someone still on an old paid plan sees the plan, to cancel it.
  if (!PAYWALL_ON && !(active && !dev)) {
    return (
      <AppShell>
        <div className="mx-auto w-full max-w-lg">
          <p className="eyebrow">your plan</p>
          <h1 className="page-title mt-2">
            There’s nothing <em>to pay</em>.
          </h1>
          <p className="page-lede mt-4">
            firstoffer is free. Every job near you and every application email, no plan and no card.
          </p>
          <div className="btn-row mt-8 flex flex-wrap gap-3">
            <Link href="/stack" className="btn-primary">
              Go to my jobs
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  async function lockDevice() {
    setCanceling(true);
    try {
      await fetchRetry("/api/dev-access", { method: "DELETE" });
      setBilling({ plan: "free", active: false });
    } catch {
      setNote("Couldn’t reach the server. Check your connection and try again.");
    } finally {
      setCanceling(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-lg">
        <p className="eyebrow">your plan</p>
        <h1 className="page-title mt-2">
          {active ? (
            <>
              You’re <em>in</em>.
            </>
          ) : (
            <>
              One plan. <em>{PLAN_PRICE_LABEL}</em> a month.
            </>
          )}
        </h1>
        <p className="page-lede mt-4">
          {active
            ? "Every job near you is open on every device you sign in on."
            : "Everything firstoffer does, for less than an hour of your first paycheck. Stripe handles the payment."}
        </p>

        <div className="mt-6">
          <AccountCard next="/billing" />
        </div>

        {canceled && (
          <p className="notice mt-6">Checkout was canceled. Nothing was charged.</p>
        )}
        {note && <p className="notice mt-6">{note}</p>}

        {active ? (
          <div className="surface mt-8 px-6 py-6">
            <p className="eyebrow">active</p>
            <p className="mt-2 font-display text-2xl font-bold text-[var(--ink)]">
              {dev
                ? "Full access"
                : state.billing.plan === "weekly"
                  ? PLAN_COPY.weekly.amountLabel
                  : PLAN_COPY.monthly.amountLabel}
            </p>
            {dev && (
              <p className="mt-1 text-sm text-[var(--muted)]">
                Unlocked with a discount code on this device. Nothing is billed.
              </p>
            )}
            {!dev && (
              <p className="mt-1 text-sm text-[var(--muted)]">
                {endsAt
                  ? `Canceled. Open until ${formatDay(endsAt)}, then it stops. No more charges.`
                  : "Renews every month. Cancel anytime and keep it until the month you paid for ends."}
              </p>
            )}
            <div className="btn-row mt-6 flex flex-wrap gap-3">
              <Link href="/stack" className="btn-primary">
                Back to my jobs
              </Link>
              {dev ? (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => void lockDevice()}
                  disabled={canceling}
                >
                  {canceling ? "Locking…" : "Lock this device"}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => void openPortal()}
                    disabled={opening || canceling}
                  >
                    {opening ? "Opening…" : endsAt ? "Keep my plan" : "Card & invoices"}
                  </button>
                  {!endsAt && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        if (
                          window.confirm(
                            "Cancel your plan? You keep every job until the month you paid for ends, and you won’t be charged again.",
                          )
                        ) {
                          void cancelPlan();
                        }
                      }}
                      disabled={canceling || opening}
                    >
                      {canceling ? "Canceling…" : "Cancel plan"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-8">
            <Paywall clientRef={state.clientRef} title="Unlock firstoffer" />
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
          <p className="py-24 text-[var(--muted)]">Checking your plan…</p>
        </AppShell>
      }
    >
      <BillingInner />
    </Suspense>
  );
}
