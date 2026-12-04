"use client";

import Link from "next/link";
import { useState } from "react";
import { PLAN_COPY } from "@/lib/entitlements";

type Props = {
  title: string;
  body: string;
  clientRef: string;
  compact?: boolean;
  /** What just hooked them — keep it concrete */
  hook?: string;
};

export function Paywall({ title, body, clientRef, compact, hook }: Props) {
  const [busy, setBusy] = useState<"weekly" | "monthly" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function checkout(plan: "weekly" | "monthly") {
    setBusy(plan);
    setMessage(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, clientRef }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        demo?: boolean;
        url?: string;
        error?: string;
      };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setMessage(
        data.error ||
          "Stripe isn’t connected yet. Drop the keys in .env — we won’t fake a receipt.",
      );
    } catch {
      setMessage("Couldn’t reach billing. Try again in a second.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div
      className={`border border-[var(--line-strong)] bg-[var(--panel)] ${
        compact ? "px-5 py-5" : "px-6 py-7"
      }`}
    >
      <p className="eyebrow">worth paying for</p>
      <h2
        className={`mt-2 font-display text-[var(--cream)] ${
          compact ? "text-xl" : "text-2xl"
        }`}
      >
        {title}
      </h2>
      {hook && (
        <p className="mt-3 border-l-2 border-[var(--lime)] pl-3 text-sm leading-relaxed text-[rgba(236,238,242,0.82)]">
          {hook}
        </p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{body}</p>

      <ul className="mt-5 space-y-2 text-sm text-[rgba(236,238,242,0.78)]">
        <li>nearby places that actually asked for help (with your location)</li>
        <li>more doc unlocks / day so you can finish real applications</li>
        <li>full tracker + checklist so you don’t lose the thread</li>
      </ul>

      <div className={`mt-6 grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
        {(["weekly", "monthly"] as const).map((plan) => (
          <button
            key={plan}
            type="button"
            className="border border-[var(--line-strong)] px-4 py-3 text-left transition hover:border-[var(--lime)]"
            disabled={busy !== null}
            onClick={() => checkout(plan)}
          >
            <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
              {PLAN_COPY[plan].label}
            </p>
            <p className="mt-1 font-display text-lg text-[var(--cream)]">
              {PLAN_COPY[plan].amountLabel}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              {busy === plan ? "opening Stripe…" : PLAN_COPY[plan].blurb}
            </p>
          </button>
        ))}
      </div>

      {message && (
        <p className="mt-4 text-sm leading-relaxed text-[var(--coral)]">{message}</p>
      )}

      <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
        outcome we’re selling: a faster path to a real first role or help gig near you —
        not “premium AI vibes.”{" "}
        <Link
          href="/billing"
          className="text-[var(--lime)] underline-offset-2 hover:underline"
        >
          what’s included
        </Link>
      </p>
    </div>
  );
}
