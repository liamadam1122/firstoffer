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
import { firebaseAuth, friendlyAuthError } from "@/lib/auth/firebase-client";
import { isPwnedPassword } from "@/lib/auth/pwned";
import { useStripeBilling } from "@/lib/billing-sync";
import { PLAN_COPY } from "@/lib/entitlements";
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

function PasswordSection({ user }: { user: Account }) {
  const [stage, setStage] = useState<"idle" | "confirm" | "form" | "done">("idle");
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [hasPassword, setHasPassword] = useState(user.provider === "password");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!fbUser || busy) return;
    setError(null);
    if (next.length < 8) return setError("Pick a password with at least 8 characters.");
    if (next !== again) return setError("The two passwords don’t match.");
    setBusy(true);
    try {
      if (await isPwnedPassword(next)) {
        throw new Error("That password has shown up in a data leak on another site. Pick one you haven’t used before.");
      }
      const fb = await import("firebase/auth");
      if (fbUser.providerData.some((p) => p.providerId === "password")) {
        await fb.updatePassword(fbUser, next);
      } else {
        await fb.linkWithCredential(fbUser, fb.EmailAuthProvider.credential(user.email, next));
      }
      setHasPassword(true);
      setStage("done");
      setNext("");
      setAgain("");
      const auth = await firebaseAuth();
      if (auth) await fb.signOut(auth).catch(() => undefined);
    } catch (err) {
      const msg = err instanceof Error && !("code" in err) ? err.message : friendlyAuthError(err);
      if (msg) setError(msg);
    } finally {
      setBusy(false);
    }
  }

  async function sendReset() {
    const auth = await firebaseAuth();
    if (!auth) return;
    const { sendPasswordResetEmail } = await import("firebase/auth");
    await sendPasswordResetEmail(auth, user.email, { url: `${location.origin}/login` }).catch(() => undefined);
    setResetSent(true);
  }

  const verb = hasPassword ? "Change password" : "Add a password";
  return (
    <Section title="Password" eyebrow="security">
      <p className="text-sm text-[var(--ink-soft)]">
        {hasPassword
          ? "Use at least 8 characters. We check new passwords against known data leaks."
          : "You sign in with Google. Add a password to also sign in with your email, for example in the app."}
      </p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={stage}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {stage === "idle" && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
              <button type="button" className="btn-ghost" onClick={() => setStage("confirm")}>
                {verb}
              </button>
              {hasPassword && (
                <button type="button" className="login-link text-sm" onClick={() => void sendReset()} disabled={resetSent}>
                  {resetSent ? "Reset link sent to your email" : "Forgot it? Email me a reset link"}
                </button>
              )}
            </div>
          )}
          {stage === "confirm" && (
            <div className="mt-4">
              <ConfirmIdentity
                account={user}
                actionLabel="change your password"
                onConfirmed={(u) => {
                  setFbUser(u);
                  setHasPassword(u.providerData.some((p) => p.providerId === "password"));
                  setStage("form");
                }}
              />
              <button type="button" className="login-link mt-3 text-sm" onClick={() => setStage("idle")}>
                Cancel
              </button>
            </div>
          )}
          {stage === "form" && (
            <form className="mt-4" onSubmit={save}>
              <label className="field-label" htmlFor="new-password">
                New password
              </label>
              <input
                id="new-password"
                className="field mt-2"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
              <label className="field-label mt-4 block" htmlFor="new-password-again">
                Type it again
              </label>
              <input
                id="new-password-again"
                className="field mt-2"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                required
                value={again}
                onChange={(e) => setAgain(e.target.value)}
              />
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button type="submit" className="btn-primary" disabled={busy || !next || !again}>
                  {busy ? "Saving…" : hasPassword ? "Save new password" : "Add password"}
                </button>
                <button type="button" className="login-link text-sm" onClick={() => setStage("idle")}>
                  Cancel
                </button>
              </div>
            </form>
          )}
          {stage === "done" && (
            <p className="notice mt-4 flex items-center gap-2" role="status">
              <IconCheck size={16} strokeWidth={2.6} /> Password saved. Use it next time you sign in with your email.
            </p>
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

function DeleteSection({ user }: { user: Account }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const armed = typed.trim().toUpperCase() === "DELETE";

  async function remove(fbUser: User) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ action: "delete", idToken: await fbUser.getIdToken() }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Couldn’t delete the account. Nothing was changed.");
      // Billing is stopped and the session is gone; now remove the sign-in itself.
      await fbUser.delete().catch(() => undefined);
      setAccount(null);
      resetAppState();
      setBilling({ plan: "free", active: false });
      try {
        localStorage.removeItem("fo_app_login");
      } catch {
        // ignore
      }
      window.location.assign("/?deleted=1");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t delete the account.");
      setBusy(false);
    }
  }

  return (
    <Section title="Delete account" eyebrow="danger zone" tone="danger">
      <p className="text-sm text-[var(--ink-soft)]">
        Cancels your plan straight away (no more charges), deletes your sign-in, and clears your saved
        jobs and details on this device. This can’t be undone.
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
          {armed && (
            <div className="mt-4">
              {busy ? (
                <p className="loading-line" role="status">Deleting…</p>
              ) : (
                <ConfirmIdentity account={user} actionLabel="delete your account" onConfirmed={remove} />
              )}
            </div>
          )}
          <button type="button" className="login-link mt-4 text-sm" onClick={() => { setOpen(false); setTyped(""); }}>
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
