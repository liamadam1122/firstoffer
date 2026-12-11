"use client";

import Link from "next/link";
import { useState } from "react";
import { signOut, useAccount } from "@/lib/auth/account";
import { readAppState, setBilling } from "@/lib/store";

/** "Signed in as …" with sign out, or a nudge to sign in. */
export function AccountCard({ next = "/account" }: { next?: string }) {
  const { ready, user } = useAccount();
  const [busy, setBusy] = useState(false);

  if (!ready) return <div className="account-card is-loading" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="account-card">
        <span className="account-avatar" aria-hidden="true">
          ?
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[var(--ink)]">You’re not signed in</p>
          <p className="text-xs text-[var(--muted)]">Sign in to keep your plan on every device.</p>
        </div>
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-primary !min-h-0 shrink-0 !px-4 !py-2 text-sm">
          Sign in
        </Link>
      </div>
    );
  }

  const initial = (user.name || user.email).trim().charAt(0).toUpperCase();
  return (
    <div className="account-card">
      <span className="account-avatar" aria-hidden="true">
        {user.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.picture} alt="" referrerPolicy="no-referrer" />
        ) : (
          initial
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[var(--ink)]">{user.name || "Signed in"}</p>
        <p className="truncate font-mono text-xs text-[var(--muted)]">
          {user.email}
          {user.provider === "google.com" ? " · Google" : ""}
        </p>
      </div>
      <button
        type="button"
        className="btn-ghost !min-h-0 shrink-0 !px-4 !py-2 text-sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await signOut();
          // The plan lives on the account: this device goes back to the preview.
          const billing = readAppState().billing;
          if (billing.active && !billing.dev) setBilling({ plan: "free", active: false });
          window.location.assign("/");
        }}
      >
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
