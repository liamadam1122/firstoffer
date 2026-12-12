import { NextResponse } from "next/server";
import {
  accountForSession,
  changePassword,
  checkSignIn,
  deleteAccount,
  passwordProblem,
  sessionUserFor,
  type StoredAccount,
} from "@/lib/auth/accounts";
import { verifyFirebaseIdToken } from "@/lib/auth/firebase-token";
import { NO_STORE, allowAuthAttempt, authError, readJson, signedIn } from "@/lib/auth/responses";
import { SESSION_COOKIE, sameOrigin, sessionCookieOptions, sessionUser, type SessionUser } from "@/lib/auth/session";
import { LIVE_SUBSCRIPTION, UID_KEY, findCustomer, forgetAccountPlan } from "@/lib/billing-account";
import { getStripe, stripeConfigured } from "@/lib/stripe";
import { deleteSync, syncConfigured } from "@/lib/sync-store";

/** A fresh Google "confirm it's you": five minutes old at most. */
const RECENT_S = 5 * 60;

/**
 * Sensitive account actions. Each needs the session cookie AND proof made
 * right now, so a borrowed, already-open laptop can't change the password or
 * delete the account:
 *   - email accounts: the current password
 *   - Google accounts: a Google sign-in from the last few minutes (idToken)
 *
 *   { action: "verify", ... }                          -> just checks the proof
 *   { action: "change-password", password, next }      -> email accounts only
 *   { action: "delete", ... }                          -> cancels the plan, unlinks billing,
 *                                                         removes the account, signs out
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That request came from another site.");
  if (!allowAuthAttempt(req, "account")) {
    return authError(429, "Too many tries. Wait a few minutes and try again.");
  }
  const user = sessionUser(req);
  if (!user) return authError(401, "Sign in first.", "signin");

  const body = await readJson<{ action: unknown; idToken: unknown; password: unknown; next: unknown }>(req);

  let own: StoredAccount | null = null;
  if (user.provider === "password") {
    try {
      own = await accountForSession(user);
    } catch {
      return authError(503, "Accounts are having trouble right now. Try again in a minute.", "store");
    }
    if (!own) return authError(401, "This account no longer exists. Sign in again.", "signin");
    const password = typeof body.password === "string" ? body.password.slice(0, 256) : "";
    if (!password) return authError(400, "Type your current password.", "missing");
    const check = await checkSignIn(own.email, password).catch(() => null);
    if (!check) return authError(503, "Accounts are having trouble right now. Try again in a minute.", "store");
    if (!check.ok) {
      return check.reason === "locked"
        ? authError(429, "Too many wrong passwords. Wait 15 minutes and try again.", "locked")
        : authError(401, "That’s not your current password.", "wrong");
    }
    own = check.account;
  } else {
    const result = await verifyFirebaseIdToken(body.idToken, Date.now(), RECENT_S);
    if (!result.ok) {
      if (result.reason === "stale") return authError(401, "Confirm it’s you again, then try once more.", "stale");
      return authError(401, "We couldn’t confirm it’s you. Try again.", result.reason);
    }
    if (result.user.uid !== user.uid) {
      return authError(403, "That’s a different account from the one signed in here.", "mismatch");
    }
  }

  if (body.action === "verify") {
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }

  if (body.action === "change-password") {
    if (!own) return authError(400, "Google accounts change their password at Google.", "google");
    const problem = passwordProblem(body.next);
    if (problem) return authError(400, problem, "password");
    try {
      await changePassword(own, body.next as string);
    } catch {
      return authError(503, "We couldn’t save the new password. Try again in a minute.", "store");
    }
    // Other devices get signed out; this one gets a fresh session.
    return signedIn(req, sessionUserFor(own));
  }

  if (body.action === "delete") {
    const stopped = await stopBilling(user);
    if (!stopped) {
      return authError(502, "Stripe didn’t confirm the cancel, so nothing was deleted. Try again.", "stripe");
    }
    try {
      if (own) await deleteAccount(own);
      if (syncConfigured()) await deleteSync(user.uid).catch(() => undefined);
    } catch {
      return authError(503, "Your plan is cancelled, but the account couldn’t be removed yet. Try again.", "store");
    }
    const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(req), maxAge: 0 });
    return res;
  }

  return authError(400, "Unknown action.");
}

/** Cancels any live plan and unlinks the Stripe customer (kept for receipts and tax records). */
async function stopBilling(user: SessionUser): Promise<boolean> {
  if (!stripeConfigured()) return true;
  const stripe = getStripe();
  if (!stripe) return true;
  try {
    const customer = await findCustomer(stripe, user);
    if (customer) {
      const subs = await stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 20 });
      for (const sub of subs.data) {
        if (LIVE_SUBSCRIPTION.has(sub.status) || sub.status === "incomplete") {
          await stripe.subscriptions.cancel(sub.id);
        }
      }
      await stripe.customers.update(customer.id, {
        metadata: { [UID_KEY]: "", deleted_uid: user.uid, deleted_at: new Date().toISOString() },
      });
    }
    forgetAccountPlan(user.uid);
    return true;
  } catch {
    return false;
  }
}
