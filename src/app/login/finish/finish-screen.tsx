"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { refreshAccount, safeNext, setAccount, type Account } from "@/lib/auth/account";
import { clearBrowserLogin, pendingBrowserLogin, validHandoffCode } from "@/lib/auth/app-login";

/** The app lands here from firstoffer://auth?code=… and swaps the code for a session. */
export function FinishScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const code = params.get("code");
    const pending = pendingBrowserLogin();
    // Take the code out of the address bar and history straight away.
    window.history.replaceState(null, "", "/login/finish");
    if (!validHandoffCode(code) || !pending) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError("This sign-in was started somewhere else or has expired. Tap Continue with Google again.");
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/auth/handoff/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          cache: "no-store",
          body: JSON.stringify({ code, verifier: pending.verifier }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; user?: Account; error?: string };
        if (!res.ok || !data.ok || !data.user) throw new Error(data.error || "Couldn’t finish signing in.");
        clearBrowserLogin();
        setAccount(data.user);
        void refreshAccount();
        router.replace(safeNext(pending.next));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn’t finish signing in.");
      }
    })();
  }, [params, router]);

  return (
    <AppShell showNav={false}>
      <div className="mx-auto flex w-full max-w-[27rem] flex-1 flex-col justify-center py-10">
        {error ? (
          <div className="login-pass">
            <div className="login-pass-body">
              <h1 className="page-title">That didn’t go through</h1>
              <p className="page-lede mt-3">{error}</p>
              <Link href="/login" className="btn-primary mt-7 w-full">
                Back to sign in
              </Link>
            </div>
          </div>
        ) : (
          <p className="loading-line justify-center py-24" role="status">
            <span className="loading-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Signing you in…
          </p>
        )}
      </div>
    </AppShell>
  );
}
