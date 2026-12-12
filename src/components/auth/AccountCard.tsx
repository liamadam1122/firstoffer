"use client";

import Link from "next/link";
import { useAccount } from "@/lib/auth/account";
import { PAYWALL_ON } from "@/lib/paywall";
import { Avatar } from "./Avatar";

/** Who's signed in, with a way into account settings; or a nudge to sign in. */
export function AccountCard({ next = "/account" }: { next?: string }) {
  const { ready, user } = useAccount();

  if (!ready) return <div className="account-card is-loading" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="account-card">
        <Avatar user={null} size={38} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[var(--ink)]">You’re not signed in</p>
          <p className="text-xs text-[var(--muted)]">{PAYWALL_ON ? "Sign in to keep your plan on every device." : "Optional. Sign in to keep your jobs on every device."}</p>
        </div>
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-primary !min-h-0 shrink-0 !px-4 !py-2 text-sm">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <Link href="/account/settings" className="account-card is-link" aria-label="Account settings">
      <Avatar user={user} size={38} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[var(--ink)]">{user.name || "Your account"}</p>
        <p className="truncate font-mono text-xs text-[var(--muted)]">{user.email}</p>
      </div>
      <span className="account-card-go" aria-hidden="true">
        <span className="account-card-go-label">Account settings </span>→
      </span>
    </Link>
  );
}
