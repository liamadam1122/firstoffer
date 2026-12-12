"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/auth/Avatar";
import { ConfirmIdentity } from "@/components/auth/ConfirmIdentity";
import { IconArrowRight, IconCheck, IconLock } from "@/components/Icons";
import { setAccount, signOut, useAccount, type Account } from "@/lib/auth/account";
import { isPwnedPassword } from "@/lib/auth/pwned";
import { useStripeBilling } from "@/lib/billing-sync";
import { PLAN_COPY } from "@/lib/entitlements";
import { PAYWALL_ON } from "@/lib/paywall";
import { readAppState, resetAppState, setBilling, useAppState } from "@/lib/store";

const EASE = [0.22, 1, 0.36, 1] as const;

export function SettingsScreen() {
  const router = useRouter();
  const { ready, user } = useAccount();

  useEffect(() => {
    if (ready && !user) router.replace("/login?next=/account/settings");
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <AppShell>
        <p className="loading-line py-24" role="status">
          <span className="loading-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          Loading your account…
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-xl">
        <p className="eyebrow">account settings</p>
        <div className="settings-hero mt-3">
          <Avatar user={user} size={64} />
          <div className="min-w-0">
            <h1 className="font-display text-[2rem] font-bold leading-[1.05] tracking-[-0.035em] text-[var(--ink)] break-anywhere">
              {user.name || "Your account"}
            </h1>
            <p className="mt-1 truncate font-mono text-sm text-[var(--muted)]">{user.email}</p>
          </div>
        </div>

        <Section title="Profile" eyebrow="who you are">
          <LockedRow label="Name" value={user.name || "Not set"} />
          <LockedRow label="Email" value={user.email} />
          <p className="mt-3 text-sm text-[var(--muted)]">
            Your name and email sign every application, so they’re fixed to your account. If one is
            wrong,{" "}
            <Link href="/feedback" className="login-link">
              tell us
            </Link>{" "}
            and we’ll correct it.
          </p>
          <div className="settings-row mt-4">
            <span className="settings-row-label">Signs in with</span>
            <span className="settings-row-value">{user.provider === "google.com" ? "Google" : "Email and password"}</span>
          </div>
        </Section>

        <PasswordSection user={user} />

        <PlanSection />

        <Section title="This device" eyebrow="sessions">
          <p className="text-sm text-[var(--ink-soft)]">
            You stay signed in here for 30 days after you last use firstoffer.
          </p>
          <SignOutButton />
        </Section>

        <DeleteSection user={user} />
      </div>
    </AppShell>
  );
}

function Section({ title, eyebrow, children, tone }: { title: string; eyebrow: string; children: React.ReactNode; tone?: "danger" }) {
  return (
    <section className={`settings-section ${tone === "danger" ? "is-danger" : ""}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-1 font-display text-[1.45rem] font-bold tracking-[-0.03em] text-[var(--ink)]">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function LockedRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="settings-row">
      <span className="settings-row-label">{label}</span>
      <span className="settings-row-value break-anywhere">
        {value}
        <IconLock size={14} className="text-[var(--muted)]" />
      </span>
    </div>
  );
}

function PlanSection() {
  const ready = useStripeBilling();
  const { billing } = useAppState();
  const label = billing.dev
    ? "Full access (discount code)"
    : billing.active
      ? billing.plan === "weekly"
        ? PLAN_COPY.weekly.amountLabel
        : PLAN_COPY.monthly.amountLabel
      : "No plan yet";
  // Free for everyone: only someone still on an old paid plan needs this, to cancel it.
  if (!PAYWALL_ON && !(billing.active && !billing.dev)) return null;
  return (
    <Section title="Plan" eyebrow="billing">
      <div className="settings-row">
        <span className="settings-row-label">Status</span>
        <span className="settings-row-value">
          {!ready ? "Checking…" : billing.active ? <><span className="status-dot" /> {label}</> : label}
        </span>
      </div>
      <Link href="/billing" className="btn-ghost mt-4">
        {billing.active ? "Manage plan and billing" : "See the plan"}
        <IconArrowRight size={18} className="btn-arrow" />
      </Link>
    </Section>
  );
}

function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost mt-4"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await signOut();
        const billing = readAppState().billing;
        if (billing.active && !billing.dev) setBilling({ plan: "free", active: false });
        window.location.assign("/");
      }}
    >
      {busy ? "Signing out…" : "Sign out on this device"}
    </button>
  );
}

async function accountCall(body: Record<string, unknown>): Promise<{ ok?: boolean; error?: string; user?: Account }> {
  const res = await fetch("/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; user?: Account };
  if (!res.ok || !data.ok) throw new Error(data.error || "That didn’t work. Try again.");
  return data;
}

function PasswordSection({ user }: { user: Account }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user.provider === "google.com") {
    return (
      <Section title="Password" eyebrow="security">
        <p className="text-sm text-[var(--ink-soft)]">
          You sign in with Google, so there’s no firstoffer password. Your Google account’s password and
          2-step verification protect it.
        </p>
      </Section>
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (next.length < 8) return setError("Pick a new password with at least 8 characters.");
    if (next !== again) return setError("The two new passwords don’t match.");
    if (next === current) return setError("The new password is the same as the current one.");
    setBusy(true);
    try {
      if (await isPwnedPassword(next)) {
        throw new Error("That password has shown up in a data leak on another site. Pick one you haven’t used before.");
      }
      await accountCall({ action: "change-password", password: current, next });
      setDone(true);
      setOpen(false);
      setCurrent("");
      setNext("");
      setAgain("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t change the password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="Password" eyebrow="security">
      <p className="text-sm text-[var(--ink-soft)]">
        Use at least 8 characters. Changing it signs you out on your other devices.
      </p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={open ? "form" : done ? "done" : "idle"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {!open && done && (
            <p className="notice mt-4 flex items-center gap-2" role="status">
              <IconCheck size={16} strokeWidth={2.6} /> Password changed. Use the new one next time you sign in.
            </p>
          )}
          {!open && (
            <button type="button" className="btn-ghost mt-4" onClick={() => { setOpen(true); setDone(false); setError(null); }}>
              Change password
            </button>
          )}
          {open && (
            <form className="mt-4" onSubmit={save}>
              <PasswordField id="current-password" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
              <PasswordField id="new-password" label="New password" value={next} onChange={setNext} autoComplete="new-password" className="mt-4" />
              <PasswordField id="new-password-again" label="New password again" value={again} onChange={setAgain} autoComplete="new-password" className="mt-4" />
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button type="submit" className="btn-primary" disabled={busy || !current || !next || !again}>
                  {busy ? "Saving…" : "Save new password"}
                </button>
                <button type="button" className="login-link text-sm" onClick={() => { setOpen(false); setError(null); }}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </AnimatePresence>
      {error && (
        <p className="login-error mt-4" role="alert">
          {error}
        </p>
      )}
    </Section>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  className = "",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field mt-2"
        type="password"
        autoComplete={autoComplete}
        maxLength={128}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function DeleteSection({ user }: { user: Account }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const armed = typed.trim().toUpperCase() === "DELETE";
  const google = user.provider === "google.com";
  const { billing } = useAppState();

  function cleanUp() {
    setAccount(null);
    resetAppState();
    setBilling({ plan: "free", active: false });
    try {
      localStorage.removeItem("fo_app_login");
    } catch {
      // ignore
    }
    window.location.assign("/?deleted=1");
  }

  async function removeOwn(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !armed || !password) return;
    setBusy(true);
    setError(null);
    try {
      await accountCall({ action: "delete", password });
      cleanUp();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t delete the account.");
      setBusy(false);
    }
  }

  async function removeGoogle(fbUser: User) {
    setBusy(true);
    setError(null);
    try {
      await accountCall({ action: "delete", idToken: await fbUser.getIdToken() });
      await fbUser.delete().catch(() => undefined);
      cleanUp();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t delete the account.");
      setBusy(false);
    }
  }

  return (
    <Section title="Delete account" eyebrow="danger zone" tone="danger">
      <p className="text-sm text-[var(--ink-soft)]">
        {PAYWALL_ON || billing.active
          ? "Cancels your plan straight away (no more charges), deletes your account, and clears your saved jobs and details. This can’t be undone."
          : "Deletes your account and clears your saved jobs and details. This can’t be undone."}
      </p>
      {!open ? (
        <button type="button" className="btn-danger mt-4" onClick={() => setOpen(true)}>
          Delete my account
        </button>
      ) : (
        <div className="mt-4">
          <label className="field-label" htmlFor="delete-confirm">
            Type DELETE to confirm
          </label>
          <input
            id="delete-confirm"
            className="field mt-2 font-mono uppercase tracking-[0.1em]"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          {armed &&
            (busy ? (
              <p className="loading-line mt-4" role="status">
                Deleting…
              </p>
            ) : google ? (
              <div className="mt-4">
                <ConfirmIdentity account={user} actionLabel="delete your account" onConfirmed={removeGoogle} />
              </div>
            ) : (
              <form className="mt-4" onSubmit={removeOwn}>
                <PasswordField
                  id="delete-password"
                  label="Your password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                />
                <button type="submit" className="btn-danger mt-4" disabled={!password}>
                  Delete my account for good
                </button>
              </form>
            ))}
          <button
            type="button"
            className="login-link mt-4 block text-sm"
            onClick={() => {
              setOpen(false);
              setTyped("");
              setPassword("");
            }}
          >
            Keep my account
          </button>
        </div>
      )}
      {error && (
        <p className="login-error mt-4" role="alert">
          {error}
        </p>
      )}
    </Section>
  );
}
