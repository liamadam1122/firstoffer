"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { useAccount } from "@/lib/auth/account";
import { PLAN_PRICE_LABEL } from "@/lib/entitlements";
import { fetchRetry } from "@/lib/net";
import { readAppState, setBilling } from "@/lib/store";
import { IconArrowRight, IconCheck, IconLock } from "./Icons";

type Props = {
  title: string;
  body?: string;
  /** No longer used: the plan belongs to the signed-in account. */
  clientRef?: string;
  compact?: boolean;
  /** What is waiting for them, in numbers. Keep it concrete and true. */
  hook?: React.ReactNode;
  perks?: boolean;
};

export const PLAN_PERKS = [
  "Every first job near you: cafés, shops, restaurants, supermarkets",
  "A deck ranked by your hobbies and past jobs, that learns from every swipe",
  "A ready-to-send application email for each job you like",
  "The hiring email address, when it’s public on the posting or their site",
  "A saved list so you know what you sent and who replied",
];

export function Paywall({ title, body, compact, hook, perks = true }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const lock = useRef(false);
  const { ready, user } = useAccount();
  const pathname = usePathname();
  const loginHref = `/login?mode=signup&next=${encodeURIComponent(pathname || "/stack")}`;

  async function checkout() {
    if (!user) {
      window.location.assign(loginHref);
      return;
    }
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage(null);
    let leaving = false;
    try {
      const res = await fetchRetry("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "monthly" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string | null;
        error?: string;
        code?: string;
        already?: boolean;
      };
      if (data.code === "signin") {
        leaving = true;
        window.location.assign(loginHref);
        return;
      }
      if (data.ok && data.already) {
        // Paid already on this account (another device): just unlock here.
        leaving = true;
        setBilling({ plan: "monthly", active: true });
        window.location.reload();
        return;
      }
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
            {ready && !user ? "Sign up to unlock" : "Unlock everything"} for {PLAN_PRICE_LABEL}/month
            <IconArrowRight size={18} className="btn-arrow" />
          </>
        )}
      </button>
      <p className="mt-3 text-center text-xs text-[var(--muted)]">
        {ready && !user ? (
          <>
            Takes a few seconds with Google. Already have an account?{" "}
            <a href={loginHref.replace("mode=signup&", "")} className="login-link">
              Sign in
            </a>
          </>
        ) : (
          "Secure checkout by Stripe. Cancel anytime from your account."
        )}
      </p>
      {ready && !user && hasOldBrowserPlan() && (
        <p className="notice mt-4" role="status">
          You paid on this browser before accounts existed. Sign in and your plan moves to your
          account automatically.
        </p>
      )}

      {message && (
        <p className="notice mt-4" role="alert">
          {message}
        </p>
      )}

      <CodeEntry />
    </div>
  );
}

function hasOldBrowserPlan(): boolean {
  try {
    return Boolean(readAppState().billing.sessionId);
  } catch {
    return false;
  }
}

/**
 * Looks like an ordinary discount code box. The real code is DEV_ACCESS_CODE on
 * the server; it is checked there and never ships to the browser.
 */
function CodeEntry() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const lock = useRef(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (lock.current || !code.trim()) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    let unlocked = false;
    try {
      const res = await fetch("/api/dev-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        unlocked = true;
        setDone(true);
        // Show the confirmation, then reload so every screen asks the server
        // again with the new cookie.
        window.setTimeout(() => {
          setBilling({ plan: "monthly", active: true, dev: true });
          window.location.reload();
        }, 700);
        return;
      }
      setError(data.error || "That code isn’t valid.");
      setCode("");
    } catch {
      setError("Couldn’t check the code. Check your connection and try again.");
    } finally {
      if (!unlocked) {
        lock.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <div className="mt-4 text-center">
      {!open ? (
        <button
          type="button"
          className="text-xs font-semibold text-[var(--muted)] underline decoration-[1.5px] underline-offset-[0.24em] [text-decoration-color:color-mix(in_srgb,var(--ink)_20%,transparent)] transition-colors hover:text-[var(--ink)]"
          onClick={() => setOpen(true)}
        >
          Have a discount code?
        </button>
      ) : (
          <motion.form
            key="code"
            onSubmit={(e) => void submit(e)}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto flex max-w-sm items-stretch gap-2"
          >
            <label htmlFor="access-code" className="sr-only">
              Discount code
            </label>
            <input
              id="access-code"
              className="field min-w-0 flex-1 !py-2 text-center font-mono uppercase tracking-[0.12em] placeholder:normal-case placeholder:tracking-normal placeholder:font-sans"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={128}
              placeholder="Discount code"
              autoFocus
              value={code}
              disabled={busy}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(null);
              }}
            />
            <button
              type="submit"
              className="btn-ghost !w-auto shrink-0 !px-4 !py-2 text-sm"
              disabled={busy || !code.trim()}
            >
              {done ? <IconCheck size={16} strokeWidth={2.6} /> : busy ? "…" : "Apply"}
            </button>
          </motion.form>
      )}
      {error && (
        <p className="mt-2 text-xs font-semibold text-[var(--pop-deep)]" role="alert">
          {error}
        </p>
      )}
      {done && (
        <p className="mt-2 text-xs font-semibold text-[var(--ink)]" role="status">
          Code applied. Everything’s unlocked…
        </p>
      )}
    </div>
  );
}
