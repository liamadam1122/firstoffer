import { NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/auth/firebase-token";
import { NO_STORE, allowAuthAttempt, authError, readJson } from "@/lib/auth/responses";
import { SESSION_COOKIE, sameOrigin, sessionCookieOptions, sessionUser } from "@/lib/auth/session";
import { LIVE_SUBSCRIPTION, UID_KEY, findCustomer, forgetAccountPlan } from "@/lib/billing-account";
import { getStripe, stripeConfigured } from "@/lib/stripe";

/** A fresh "confirm it's you" sign-in: five minutes old at most. */
const RECENT_S = 5 * 60;

/**
 * Sensitive account actions. Each needs the session cookie AND a Firebase
 * sign-in from the last few minutes for the same account, so a borrowed,
 * already-open laptop can't change the password or delete the account.
 *
 *   { action: "verify", idToken }  -> confirms the re-sign-in matches this account
 *   { action: "delete", idToken }  -> cancels the plan, unlinks billing, signs out
 *                                     (the page then deletes the Firebase user)
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That request came from another site.");
  if (!allowAuthAttempt(req, "account")) {
    return authError(429, "Too many tries. Wait a few minutes and try again.");
  }
  const user = sessionUser(req);
  if (!user) return authError(401, "Sign in first.", "signin");

  const body = await readJson<{ action: unknown; idToken: unknown }>(req);
  const result = await verifyFirebaseIdToken(body.idToken, Date.now(), RECENT_S);
  if (!result.ok) {
    if (result.reason === "stale") return authError(401, "Confirm it’s you again, then try once more.", "stale");
    return authError(401, "We couldn’t confirm it’s you. Try again.", result.reason);
  }
  if (result.user.uid !== user.uid) {
    return authError(403, "That’s a different account from the one signed in here.", "mismatch");
  }

  if (body.action === "verify") {
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }

  if (body.action === "delete") {
    // Stop billing first, so a half-finished delete never leaves someone paying.
    if (stripeConfigured()) {
      const stripe = getStripe();
      if (stripe) {
        try {
          const customer = await findCustomer(stripe, user);
          if (customer) {
            const subs = await stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 20 });
            for (const sub of subs.data) {
              if (LIVE_SUBSCRIPTION.has(sub.status) || sub.status === "incomplete") {
                await stripe.subscriptions.cancel(sub.id);
              }
            }
            // Keep the customer for receipts and tax records, but unlink it.
            await stripe.customers.update(customer.id, {
              metadata: { [UID_KEY]: "", deleted_uid: user.uid, deleted_at: new Date().toISOString() },
            });
          }
          forgetAccountPlan(user.uid);
        } catch {
          return authError(502, "Stripe didn’t confirm the cancel, so nothing was deleted. Try again.", "stripe");
        }
      }
    }
    const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(req), maxAge: 0 });
    return res;
  }

  return authError(400, "Unknown action.");
}
