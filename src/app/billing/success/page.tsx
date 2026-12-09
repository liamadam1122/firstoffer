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
        <p className="py-24 text-[var(--muted)]">confirming…</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        {status === "checking" && (
          <>
            <h1 className="page-title">checking with Stripe…</h1>
            <p className="page-lede mt-4">
              Waiting on Stripe to confirm this checkout.
            </p>
          </>
        )}
        {status === "ok" && (
          <>
            <h1 className="page-title">you’re in</h1>
            <p className="page-lede mt-4">
              The rest of the jobs and the full saved list are open on this browser.
            </p>
            <button
              type="button"
              className="btn-primary mt-8 w-fit"
              onClick={() => router.push("/stack")}
            >
              back to the jobs
            </button>
          </>
        )}
        {status === "fail" && (
          <>
            <h1 className="page-title">couldn’t confirm the payment</h1>
            <p className="page-lede mt-4">
              Stripe didn’t report a paid session. If you were charged, refresh this page
              or open plans.
            </p>
            <Link href="/billing" className="btn-primary mt-8 w-fit">
              billing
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
          <p className="py-24 text-[var(--muted)]">confirming…</p>
        </AppShell>
      }
    >
      <SuccessInner />
    </Suspense>
  );
}
