"use client";

import { motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { LoginPanel } from "@/components/auth/LoginPanel";
import { IconArrowRight, IconCheck } from "@/components/Icons";

/**
 * Runs in the person's normal browser, opened by the desktop or Android app
 * (Google won't sign in inside app windows). Ends by handing a one-time code
 * back to the app through a firstoffer:// link.
 */
export function AppHandoffScreen() {
  const params = useSearchParams();
  const challenge = params.get("c") || "";
  const valid = /^[A-Za-z0-9_-]{43}$/.test(challenge);
  const [code, setCode] = useState<string | null>(null);

  const appLink = code ? `firstoffer://auth?code=${encodeURIComponent(code)}` : null;

  useEffect(() => {
    // Try to jump back on our own; the button below is there if the browser asks first.
    if (appLink) window.location.href = appLink;
  }, [appLink]);

  async function handoff(idToken: string) {
    const res = await fetch("/api/auth/handoff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ idToken, challenge }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string; error?: string };
    if (!res.ok || !data.ok || !data.code) throw new Error(data.error || "Couldn’t finish. Try again.");
    setCode(data.code);
  }

  return (
    <AppShell showNav={false}>
      <div className="mx-auto flex w-full max-w-[27rem] flex-1 flex-col justify-center py-4 sm:py-10">
        {!valid ? (
          <div className="login-pass">
            <div className="login-pass-body">
              <h1 className="page-title">This link has expired</h1>
              <p className="page-lede mt-3">
                Go back to the firstoffer app and tap <strong>Continue with Google</strong> again.
              </p>
            </div>
          </div>
        ) : appLink ? (
          <motion.div
            className="login-pass"
            initial={{ opacity: 0, y: 10, rotate: -0.6 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="login-pass-head">
              <span className="eyebrow">app sign-in</span>
              <span className="login-pass-stamp is-done">signed in</span>
            </div>
            <div className="login-pass-body">
              <h1 className="font-display text-[2.1rem] font-bold leading-[1.04] tracking-[-0.035em] text-[var(--ink)]">
                You’re signed in. <em className="display-em">Back to the app.</em>
              </h1>
              <p className="mt-3 text-[0.97rem] leading-relaxed text-[var(--ink-soft)]">
                If your browser asks, allow it to open firstoffer. This link works once, for the next
                five minutes, and only in the app that asked for it.
              </p>
              <a href={appLink} className="btn-pop mt-7 w-full">
                <IconCheck size={18} strokeWidth={2.6} /> Open the app
                <IconArrowRight size={18} className="btn-arrow" />
              </a>
              <p className="mt-4 text-center text-xs text-[var(--muted)]">You can close this tab afterwards.</p>
            </div>
          </motion.div>
        ) : (
          <LoginPanel context="for-app" next="/stack" onIdToken={handoff} />
        )}
      </div>
    </AppShell>
  );
}
