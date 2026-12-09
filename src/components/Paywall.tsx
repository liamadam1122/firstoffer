"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { PLAN_COPY } from "@/lib/entitlements";
import { fetchRetry } from "@/lib/net";

type Props = {
  title: string;
  body: string;
  clientRef: string;
  compact?: boolean;
  hook?: string;
  perks?: boolean;
  showBillingLink?: boolean;
};

export function Paywall({
  title,
  body,
  clientRef,
  compact,
  hook,
  perks = true,
  showBillingLink = true,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const lock = useRef(false);

  async function checkout() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage(null);
    let leaving = false;
    try {
      const res = await fetchRetry("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "monthly", clientRef, amount: 500 }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (data.url && data.ok !== false) {
        leaving = true;
        window.location.href = data.url;
        return;
      }
      setMessage(data.error || "Stripe isn’t connected yet, so this can’t charge you.");
    } catch {
      setMessage("I couldn’t reach billing. Try again in a second.");
    } finally {
      if (!leaving) {
        lock.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <div className={`surface ${compact ? "px-5 py-5" : "px-6 py-7"}`}>
      <p className="eyebrow">upgrade</p>
      <h2
        className={`mt-2 font-display font-semibold text-[var(--ink)] ${
          compact ? "text-xl" : "text-2xl"
        }`}
      >
        {title}
      </h2>
      {hook && (
        <p className="mt-3 border-l-2 border-[var(--pop)] pl-3 text-sm leading-relaxed text-[var(--ink-soft)]">
          {hook}
        </p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{body}</p>

      {perks && (
        <ul className="mt-5 space-y-2 text-sm text-[var(--ink-soft)]">
          <li>the rest of the jobs near you</li>
          <li>the full list of ones you liked</li>
        </ul>
      )}

      <button
        type="button"
        className="btn-primary mt-6 w-full"
        disabled={busy}
        onClick={() => void checkout()}
      >
        {busy ? "opening Stripe…" : `${PLAN_COPY.monthly.amountLabel} — pay with card`}
      </button>
      <p className="mt-3 text-center text-xs leading-relaxed text-[var(--muted)]">
        Stripe opens next. Card details stay on Stripe.
      </p>

      {message && <p className="notice mt-4">{message}</p>}

      {showBillingLink && (
        <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
          <Link href="/billing" className="btn-text text-sm">
            what’s in the plan
          </Link>
        </p>
      )}
    </div>
  );
}
