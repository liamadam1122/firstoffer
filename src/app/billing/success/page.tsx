"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { fetchRetry } from "@/lib/net";
import { readAppState, setBilling, useHasHydrated } from "@/lib/store";

function SuccessInner() {
  const hydrated = useHasHydrated();
  const params = useSearchParams();
  const router = useRouter();
  const sessionId = params.get("session_id");
  const [status, setStatus] = useState<"checking" | "ok" | "fail">("checking");

  useEffect(() => {
    if (!hydrated) return;
    if (!sessionId) {
      setStatus("fail");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const clientRef = readAppState().clientRef;
        const params = new URLSearchParams({
          session_id: sessionId,
          client_ref: clientRef,
        });
        const res = await fetchRetry(`/api/billing/status?${params.toString()}`);
        const data = (await res.json()) as {
          active?: boolean;
          plan?: "weekly" | "monthly" | null;
          configured?: boolean;
        };
        if (cancelled) return;
        if (data.configured && data.active && data.plan) {
          setBilling({
            plan: data.plan,
            active: true,
            sessionId,
          });
          setStatus("ok");
          return;
        }
        const current = readAppState().billing;
        if (!current.active || current.sessionId === sessionId) {
          setBilling({ plan: "free", active: false });
        }
        setStatus("fail");
      } catch {
        if (!cancelled) setStatus("fail");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, sessionId]);

  if (!hydrated) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">Confirming…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        {status === "checking" && (
          <>
            <h1 className="page-title">Confirming your payment…</h1>
            <p className="page-lede mt-4">
              This takes a second or two.
            </p>
          </>
        )}
        {status === "ok" && (
          <>
            <h1 className="page-title">You’re <em>in</em>.</h1>
            <p className="page-lede mt-4">
              Every job near you is unlocked. Go find your first offer.
            </p>
            <button
              type="button"
              className="btn-pop mt-8 w-fit"
              onClick={() => router.push("/stack")}
            >
              Start swiping
            </button>
          </>
        )}
        {status === "fail" && (
          <>
            <h1 className="page-title">We couldn’t confirm the payment</h1>
            <p className="page-lede mt-4">
              Stripe didn’t report a finished payment. If you were charged, refresh this
              page in a minute.
            </p>
            <Link href="/billing" className="btn-primary mt-8 w-fit">
              Back to your plan
            </Link>
          </>
        )}
      </div>
    </AppShell>
  );
}

export default function BillingSuccessPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <p className="py-24 text-[var(--muted)]">Confirming…</p>
        </AppShell>
      }
    >
      <SuccessInner />
    </Suspense>
  );
}
