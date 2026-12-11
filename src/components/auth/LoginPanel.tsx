"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { appCanUseBrowserLogin, appShell, startBrowserLogin } from "@/lib/auth/app-login";
import { firebaseAuth, firebaseClientConfigured, friendlyAuthError } from "@/lib/auth/firebase-client";
import { isPwnedPassword } from "@/lib/auth/pwned";
import { IconArrowRight, IconCheck, IconLock, IconMail } from "@/components/Icons";

type Mode = "signin" | "signup" | "reset";
type Stage =
  | { kind: "form" }
  | { kind: "verify"; email: string }
  | { kind: "reset-sent"; email: string }
  | { kind: "browser"; next: string };

/** Where the panel runs: a normal browser, or the system browser serving an app. */
export type LoginContext = "web" | "for-app";

type Props = {
  context: LoginContext;
  /** Where to land after signing in (web) or after the app picks it up. */
  next: string;
  /**
   * Swap the confirmed Firebase user's ID token for whatever this page needs
   * (a cookie on the web, a one-time code for the app). Throw an Error with a
   * readable message to show it.
   */
  onIdToken: (idToken: string) => Promise<void>;
  initialMode?: Mode;
};

const EASE = [0.22, 1, 0.36, 1] as const;

export function LoginPanel({ context, next, onIdToken, initialMode = "signin" }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [stage, setStage] = useState<Stage>({ kind: "form" });
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<null | "google" | "email" | "verify" | "resend">(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [shell, setShell] = useState<ReturnType<typeof appShell>>(null);
  const [appLogin, setAppLogin] = useState(false);
  const lock = useRef(false);
  const configured = firebaseClientConfigured();

  useEffect(() => {
    // Read once on the client: these depend on the app window, not the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShell(context === "web" ? appShell() : null);
    setAppLogin(context === "web" ? appCanUseBrowserLogin() : false);
  }, [context]);

  // Warm Firebase up while they read, so the Google window opens on the tap.
  useEffect(() => {
    if (configured && !shell) void firebaseAuth();
  }, [configured, shell]);

  async function run(kind: NonNullable<typeof busy>, task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(kind);
    setError(null);
    setNote(null);
    try {
      await task();
    } catch (e) {
      const msg = e instanceof Error && !("code" in e) ? e.message : friendlyAuthError(e);
      if (msg) setError(msg);
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  /** A signed-in Firebase user: confirmed email goes through, otherwise ask them to confirm. */
  async function finish(user: User) {
    const google = user.providerData.some((p) => p.providerId === "google.com");
    if (!user.emailVerified && !google) {
      const { sendEmailVerification } = await import("firebase/auth");
      await sendEmailVerification(user, { url: `${location.origin}/login?verified=1` }).catch(() => undefined);
      setStage({ kind: "verify", email: user.email || email });
      return;
    }
    const token = await user.getIdToken(true);
    await onIdToken(token);
    // The firstoffer cookie (or app code) is the session now; drop Firebase's copy.
    const auth = await firebaseAuth();
    if (auth) await (await import("firebase/auth")).signOut(auth).catch(() => undefined);
  }

  function google() {
    if (shell) {
      // Inside the desktop/Android app: Google only works in the real browser.
      if (!appLogin) {
        setError("Google sign-in needs the latest app. Update it, or use email for now.");
        return;
      }
      void run("google", async () => {
        await startBrowserLogin(next);
        setStage({ kind: "browser", next });
      });
      return;
    }
    void run("google", async () => {
      const auth = await firebaseAuth();
      if (!auth) throw new Error("Sign-in isn’t switched on yet. Try again later.");
      const { GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);
      await finish(result.user);
    });
  }

  function submitEmail(event: React.FormEvent) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (mode === "reset") {
      void run("email", async () => {
        const auth = await firebaseAuth();
        if (!auth) throw new Error("Sign-in isn’t switched on yet. Try again later.");
        const { sendPasswordResetEmail } = await import("firebase/auth");
        try {
          await sendPasswordResetEmail(auth, address, { url: `${location.origin}/login` });
        } catch (e) {
          // Don't reveal whether an account exists. Only real problems show.
          const code = (e as { code?: string }).code;
          if (code !== "auth/user-not-found") throw e;
        }
        setStage({ kind: "reset-sent", email: address });
      });
      return;
    }
    void run("email", async () => {
      const auth = await firebaseAuth();
      if (!auth) throw new Error("Sign-in isn’t switched on yet. Try again later.");
      const fb = await import("firebase/auth");
      if (mode === "signup") {
        const cleanName = fullName.trim().replace(/\s+/g, " ");
        if (cleanName.length < 2) throw new Error("Add your full name. It signs your applications.");
        if (password.length < 8) throw new Error("Pick a password with at least 8 characters.");
        if (await isPwnedPassword(password)) {
          throw new Error(
            "That password has shown up in a data leak on another site. Pick one you haven’t used before.",
          );
        }
        const created = await fb.createUserWithEmailAndPassword(auth, address, password);
        // The name is fixed to the account from here on.
        await fb.updateProfile(created.user, { displayName: cleanName.slice(0, 80) }).catch(() => undefined);
        await finish(created.user);
        return;
      }
      const signed = await fb.signInWithEmailAndPassword(auth, address, password);
      await finish(signed.user);
    });
  }

  function confirmed() {
    void run("verify", async () => {
      const auth = await firebaseAuth();
      const user = auth?.currentUser;
      if (!user) {
        setStage({ kind: "form" });
        setMode("signin");
        throw new Error("Sign in again to finish.");
      }
      await user.reload();
      if (!user.emailVerified) {
        throw new Error("Not confirmed yet. Open the link in the email, then tap this again.");
      }
      await finish(user);
    });
  }

  function resend() {
    void run("resend", async () => {
      const auth = await firebaseAuth();
      const user = auth?.currentUser;
      if (!user) throw new Error("Sign in again to get a new link.");
      const { sendEmailVerification } = await import("firebase/auth");
      await sendEmailVerification(user, { url: `${location.origin}/login?verified=1` });
      setNote("Sent. It can take a minute, and check spam too.");
    });
  }

  function startOver() {
    setStage({ kind: "form" });
    setError(null);
    setNote(null);
    void firebaseAuth().then(async (auth) => {
      if (auth) await (await import("firebase/auth")).signOut(auth).catch(() => undefined);
    });
  }

  const title =
    stage.kind === "verify" ? (
      <>
        Check your <em>inbox</em>.
      </>
    ) : stage.kind === "reset-sent" ? (
      <>
        Reset link <em>sent</em>.
      </>
    ) : stage.kind === "browser" ? (
      <>
        Finish in your <em>browser</em>.
      </>
    ) : mode === "signup" ? (
      <>
        Make your <em>account</em>.
      </>
    ) : mode === "reset" ? (
      <>
        Forgot your <em>password</em>?
      </>
    ) : context === "for-app" ? (
      <>
        Sign in to the <em>app</em>.
      </>
    ) : (
      <>
        Welcome <em>back</em>.
      </>
    );

  return (
    <div className="login-pass">
      <div className="login-pass-head">
        <span className="eyebrow inline-flex items-center gap-1.5">
          <IconLock size={13} /> {context === "for-app" ? "app sign-in" : "your account"}
        </span>
        <span className="login-pass-stamp" aria-hidden="true">
          {stage.kind === "verify" ? "one more step" : "secure"}
        </span>
      </div>

      <div className="login-pass-body">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage.kind === "form" ? `form-${mode}` : stage.kind}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <h1 className="font-display text-[2.1rem] font-bold leading-[1.04] tracking-[-0.035em] text-[var(--ink)] [&_em]:font-semibold [&_em]:italic [&_em]:text-[var(--pop-deep)]">
              {title}
            </h1>

            {stage.kind === "form" && (
              <>
                <p className="mt-3 text-[0.97rem] leading-relaxed text-[var(--ink-soft)]">
                  {mode === "reset"
                    ? "Type the email you signed up with and we’ll send a link to pick a new password."
                    : mode === "signup"
                      ? "Your plan and saved jobs follow your account to your phone, laptop and the app. Your name and email sign your applications, so use the real ones."
                      : "Sign in to pick up your plan and your saved jobs on this device."}
                </p>

                {!configured && (
                  <p className="notice mt-5" role="status">
                    Sign-in is being switched on. Check back in a few minutes.
                  </p>
                )}

                {mode !== "reset" && (
                  <>
                    <button
                      type="button"
                      className="btn-google mt-6"
                      onClick={google}
                      disabled={!configured || busy != null}
                    >
                      <GoogleG />
                      <span>{busy === "google" ? "Opening Google…" : "Continue with Google"}</span>
                    </button>
                    {shell && (
                      <p className="mt-2 text-center text-xs text-[var(--muted)]">
                        {appLogin
                          ? "Opens your browser to sign in with Google, then brings you back here."
                          : "Google sign-in needs the latest version of the app."}
                      </p>
                    )}

                    <div className="login-or" role="separator">
                      <span>or with email</span>
                    </div>
                  </>
                )}

                <form onSubmit={submitEmail} noValidate={false} className={mode === "reset" ? "mt-6" : ""}>
                  {mode === "signup" && (
                    <>
                      <label className="field-label" htmlFor="login-name">
                        Full name
                      </label>
                      <input
                        id="login-name"
                        className="field mt-2 mb-5"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={80}
                        value={fullName}
                        disabled={!configured}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </>
                  )}
                  <label className="field-label" htmlFor="login-email">
                    Email
                  </label>
                  <input
                    id="login-email"
                    className="field mt-2"
                    type="email"
                    autoComplete={mode === "signup" ? "email" : "username"}
                    inputMode="email"
                    autoCapitalize="off"
                    spellCheck={false}
                    required
                    maxLength={254}
                    value={email}
                    disabled={!configured}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  {mode !== "reset" && (
                    <>
                      <div className="mt-5 flex items-baseline justify-between gap-3">
                        <label className="field-label" htmlFor="login-password">
                          Password
                        </label>
                        {mode === "signin" && (
                          <button
                            type="button"
                            className="login-link"
                            onClick={() => {
                              setMode("reset");
                              setError(null);
                            }}
                          >
                            Forgot it?
                          </button>
                        )}
                      </div>
                      <div className="relative mt-2">
                        <input
                          id="login-password"
                          className="field pr-[4.6rem]"
                          type={showPassword ? "text" : "password"}
                          autoComplete={mode === "signup" ? "new-password" : "current-password"}
                          required
                          minLength={mode === "signup" ? 8 : undefined}
                          maxLength={128}
                          value={password}
                          disabled={!configured}
                          aria-describedby={mode === "signup" ? "password-hint" : undefined}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="login-peek"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-pressed={showPassword}
                          aria-controls="login-password"
                        >
                          {showPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                      {mode === "signup" && (
                        <PasswordMeter id="password-hint" value={password} />
                      )}
                    </>
                  )}

                  <button
                    type="submit"
                    className="btn-primary mt-6 w-full"
                    disabled={
                      !configured ||
                      busy != null ||
                      !email.trim() ||
                      (mode !== "reset" && !password) ||
                      (mode === "signup" && !fullName.trim())
                    }
                  >
                    {busy === "email" ? (
                      mode === "reset" ? "Sending…" : mode === "signup" ? "Making your account…" : "Signing in…"
                    ) : (
                      <>
                        {mode === "reset" ? "Send reset link" : mode === "signup" ? "Create account" : "Sign in"}
                        <IconArrowRight size={18} className="btn-arrow" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-5 text-center text-sm text-[var(--ink-soft)]">
                  {mode === "signin" ? (
                    <>
                      New here?{" "}
                      <button type="button" className="login-link" onClick={() => switchMode("signup")}>
                        Make an account
                      </button>
                    </>
                  ) : (
                    <>
                      {mode === "signup" ? "Already have one? " : "Remembered it? "}
                      <button type="button" className="login-link" onClick={() => switchMode("signin")}>
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              </>
            )}

            {stage.kind === "verify" && (
              <>
                <p className="mt-3 text-[0.97rem] leading-relaxed text-[var(--ink-soft)]">
                  We sent a link to <span className="login-email-chip">{stage.email}</span>. Open it to
                  confirm the address is yours, then come back here.
                </p>
                <div className="login-envelope mt-6" aria-hidden="true">
                  <IconMail size={26} strokeWidth={1.8} />
                </div>
                <button
                  type="button"
                  className="btn-primary mt-6 w-full"
                  onClick={confirmed}
                  disabled={busy != null}
                >
                  {busy === "verify" ? "Checking…" : "I’ve confirmed it"}
                  {busy !== "verify" && <IconCheck size={18} strokeWidth={2.6} />}
                </button>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
                  <button type="button" className="login-link" onClick={resend} disabled={busy != null}>
                    {busy === "resend" ? "Sending…" : "Send it again"}
                  </button>
                  <button type="button" className="login-link" onClick={startOver}>
                    Use a different email
                  </button>
                </div>
              </>
            )}

            {stage.kind === "reset-sent" && (
              <>
                <p className="mt-3 text-[0.97rem] leading-relaxed text-[var(--ink-soft)]">
                  If there’s an account for <span className="login-email-chip">{stage.email}</span>, a
                  link to pick a new password is on its way. It can take a minute; check spam too.
                </p>
                <button
                  type="button"
                  className="btn-primary mt-7 w-full"
                  onClick={() => {
                    setStage({ kind: "form" });
                    switchMode("signin");
                  }}
                >
                  Back to sign in
                </button>
              </>
            )}

            {stage.kind === "browser" && (
              <>
                <p className="mt-3 text-[0.97rem] leading-relaxed text-[var(--ink-soft)]">
                  We opened firstoffer in your browser. Pick your Google account there, then tap{" "}
                  <strong>Open the app</strong> and you’ll land back here, signed in.
                </p>
                <ol className="login-steps mt-6">
                  <li>Choose your Google account</li>
                  <li>Tap “Open the app”</li>
                  <li>You’re in</li>
                </ol>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
                  <button type="button" className="login-link" onClick={google} disabled={busy != null}>
                    Open the browser again
                  </button>
                  <button type="button" className="login-link" onClick={startOver}>
                    Use email instead
                  </button>
                </div>
              </>
            )}

            <AnimatePresence>
              {(error || note) && (
                <motion.p
                  key={error || note}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className={error ? "login-error mt-5" : "notice mt-5"}
                  role={error ? "alert" : "status"}
                >
                  {error || note}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="login-pass-foot">
        <span>Sign-in runs on Google’s Firebase, so we never see a Google password. Payments go through Stripe.</span>
        {context === "web" && (
          <Link href="/" className="login-link whitespace-nowrap">
            Back home
          </Link>
        )}
      </div>
    </div>
  );

  function switchMode(m: Mode) {
    setMode(m);
    setError(null);
    setNote(null);
    setPassword("");
  }
}

/** Simple, honest strength hint: length matters most. */
function PasswordMeter({ id, value }: { id: string; value: string }) {
  const len = value.length;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(value)).length;
  const score = len === 0 ? 0 : len < 8 ? 1 : len < 12 ? (variety >= 3 ? 3 : 2) : 4;
  const label = ["At least 8 characters", "Too short", "Okay", "Good", "Strong"][score];
  return (
    <div className="mt-2.5 flex items-center gap-3" id={id} aria-live="polite">
      <div className="login-meter" data-score={score} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <span className="font-mono text-[0.72rem] uppercase tracking-[0.06em] text-[var(--muted)]">{label}</span>
    </div>
  );
}

/** Google's "G", as their brand rules ask for on a Sign in with Google button. */
function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
