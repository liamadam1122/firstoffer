"use client";

import { motion } from "framer-motion";
import { useRef, useState } from "react";
import { PLAN_PRICE_LABEL } from "@/lib/entitlements";
import { fetchRetry } from "@/lib/net";
import { IconArrowRight, IconCheck, IconLock } from "./Icons";

type Props = {
  title: string;
  body?: string;
  clientRef: string;
  compact?: boolean;
  /** What is waiting for them, in numbers. Keep it concrete and true. */
  hook?: React.ReactNode;
  perks?: boolean;
};

export const PLAN_PERKS = [
  "Every first job near you: cafés, shops, restaurants, supermarkets",
  "A ready-to-send application email for each job you like",
  "The hiring email address, when it’s public on the posting or their site",
  "A saved list so you know what you sent and who replied",
];

export function Paywall({ title, body, clientRef, compact, hook, perks = true }: Props) {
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
        body: JSON.stringify({ plan: "monthly", clientRef }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (data.url && data.ok !== false) {
        leaving = true;
        window.location.assign(data.url);
        return;
      }
      setMessage(data.error || "Payments aren’t switched on yet, so nothing was charged.");
    } catch {
      setMessage("Couldn’t reach checkout. Check your connection and try again.");
    } finally {
      if (!leaving) {
        lock.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <div className={`surface relative overflow-hidden ${compact ? "px-5 py-6" : "px-6 py-7 sm:px-8"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow inline-flex items-center gap-1.5">
            <IconLock size={13} /> firstoffer plan
          </p>
          <h2
            className={`mt-2 font-display font-bold text-[var(--ink)] text-balance ${
              compact ? "text-[1.6rem]" : "text-[1.9rem]"
            }`}
          >
            {title}
          </h2>
        </div>
        <div className="shrink-0 text-right">
          <p className="price-tag">{PLAN_PRICE_LABEL}</p>
          <p className="mt-1 text-xs font-semibold text-[var(--muted)]">per month</p>
        </div>
      </div>

      {hook && (
        <div className="mt-4 rounded-xl border-[1.5px] border-[var(--ink)] bg-[var(--pop-wash)] px-4 py-3 text-[0.97rem] font-semibold leading-snug text-[var(--ink)]">
          {hook}
        </div>
      )}
      {body && <p className="mt-4 text-[0.97rem] leading-relaxed text-[var(--ink-soft)]">{body}</p>}

      {perks && (
        <ul className="check-list mt-5">
          {PLAN_PERKS.map((perk, i) => (
            <motion.li
              key={perk}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 + i * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <IconCheck size={18} strokeWidth={2.6} />
              <span>{perk}</span>
            </motion.li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="btn-pop mt-7 w-full text-[1.02rem]"
        disabled={busy}
        onClick={() => void checkout()}
      >
        {busy ? (
          "Opening secure checkout…"
        ) : (
          <>
            Unlock everything for {PLAN_PRICE_LABEL}/month
            <IconArrowRight size={18} className="btn-arrow" />
          </>
        )}
      </button>
      <p className="mt-3 text-center text-xs text-[var(--muted)]">
        Secure checkout by Stripe. Cancel anytime from your account.
      </p>

      {message && (
        <p className="notice mt-4" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
