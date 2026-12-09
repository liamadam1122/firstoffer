"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { fetchRetry } from "@/lib/net";
import {
  hydrateFromServer,
  readAppState,
  useAppState,
  useHasHydrated,
} from "@/lib/store";
import { profileReady } from "@/lib/types";

type Me = {
  signedIn?: boolean;
  name?: string;
  email?: string;
  simulated?: boolean;
};

type AccountPayload = {
  ok?: boolean;
  hasAccount?: boolean;
  name?: string;
  email?: string;
  state?: Record<string, unknown> | null;
};

export default function LoginPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const local = useAppState();
  const [me, setMe] = useState<Me | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!hydrated) return;
    let cancel = false;
    (async () => {
      setBusy(true);
      setNote(null);
      try {
        const meRes = await fetchRetry("/api/me", { cache: "no-store" }, 10000);
        const meData = (await meRes.json()) as Me;
        if (cancel) return;
        setMe(meData);
        if (!meRes.ok || !meData.signedIn) {
          setNote(
            "Sign in with Cursor or Grok to open FirstOffer. Private apps use that login — no separate password here.",
          );
          return;
        }

        const accRes = await fetchRetry("/api/account", { cache: "no-store" }, 12000);
        const acc = (await accRes.json()) as AccountPayload;
        if (cancel) return;
        if (accRes.ok && acc.hasAccount && acc.state) {
          hydrateFromServer(acc.state);
          setNote("Your saved account is loaded.");
          const next = readAppState();
          if (profileReady(next.profile)) {
            router.replace("/stack");
            return;
          }
          router.replace("/account");
          return;
        }

        if (profileReady(local.profile)) {
          setNote("No cloud save yet — we’ll keep this account when you save.");
        } else {
          setNote("You’re signed in. Set up your FirstOffer account next.");
        }
      } catch {
        if (!cancel) setNote("I couldn’t reach the account server.");
      } finally {
        if (!cancel) setBusy(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [hydrated, router, local.profile]);

  if (!hydrated || busy) {
    return (
      <AppShell>
        <p className="py-24 text-[var(--muted)]">checking your login…</p>
      </AppShell>
    );
  }

  const signedIn = Boolean(me?.signedIn);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-lg py-8">
        <p className="eyebrow">account</p>
        <h1 className="page-title mt-2">your FirstOffer login</h1>
        <p className="page-lede mt-4">
          FirstOffer is a private app. Cursor / Grok sign-in is the real login. Your
          profile and saves are stored on your account, not only in this browser.
        </p>

        <div className="surface mt-8 px-6 py-6">
          {signedIn ? (
            <>
              <p className="eyebrow">signed in</p>
              <p className="mt-2 font-display text-2xl font-semibold text-[var(--ink)]">
                {me?.name || "you"}
              </p>
              {me?.email ? (
                <p className="mt-2 text-sm text-[var(--muted)]">{me.email}</p>
              ) : null}
              {me?.simulated ? (
                <p className="notice mt-4">
                  Local preview uses a simulated viewer. On the live app this is your
                  real Cursor login.
                </p>
              ) : null}
            </>
          ) : (
            <>
              <p className="eyebrow">not signed in</p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                Open FirstOffer from Grok Build while signed in. The gate is the login
                — we don’t invent a second password form.
              </p>
            </>
          )}
        </div>

        {note && <p className="notice mt-6">{note}</p>}

        <div className="mt-8 flex flex-wrap gap-3">
          {signedIn ? (
            <>
              <Link href="/account" className="btn-primary w-fit">
                {profileReady(local.profile) ? "edit account" : "set up account"}
              </Link>
              {profileReady(local.profile) ? (
                <Link href="/stack" className="btn-ghost w-fit">
                  see the jobs
                </Link>
              ) : null}
            </>
          ) : (
            <Link href="/" className="btn-primary w-fit">
              back home
            </Link>
          )}
        </div>
      </div>
    </AppShell>
  );
}
