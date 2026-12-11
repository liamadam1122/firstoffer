"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { LoginPanel } from "@/components/auth/LoginPanel";
import { refreshAccount, safeNext, setAccount, useAccount, type Account } from "@/lib/auth/account";

export function LoginScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const { ready, user } = useAccount();

  // Already signed in (another tab, or a back button): go straight on.
  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, next, router]);

  async function exchange(idToken: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ idToken }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; user?: Account; error?: string };
    if (!res.ok || !data.ok || !data.user) {
      throw new Error(data.error || "We couldn’t sign you in. Try again.");
    }
    setAccount(data.user);
    void refreshAccount();
    router.replace(next);
  }

  return (
    <AppShell showNav={false}>
      <div className="mx-auto flex w-full max-w-[27rem] flex-1 flex-col justify-center py-4 sm:py-10">
        {params.get("verified") === "1" && (
          <p className="notice mb-5" role="status">
            Email confirmed. Sign in below, or go back to the tab where you signed up and tap
            “I’ve confirmed it”.
          </p>
        )}
        <LoginPanel
          context="web"
          next={next}
          onIdToken={exchange}
          initialMode={params.get("mode") === "signup" ? "signup" : "signin"}
        />
      </div>
    </AppShell>
  );
}
