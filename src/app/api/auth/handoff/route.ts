import { NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/auth/firebase-token";
import { NO_STORE, allowAuthAttempt, authError, readJson } from "@/lib/auth/responses";
import { issueHandoff, sameOrigin, validChallenge } from "@/lib/auth/session";

/**
 * Step 1 of signing in to the desktop or Android app with Google. The person
 * signed in on /login/app in their normal browser; we hand back a one-time,
 * five-minute code that only the app window holding the matching verifier
 * can redeem.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That sign-in came from another site.");
  if (!allowAuthAttempt(req, "handoff")) {
    return authError(429, "Too many sign-in attempts. Wait a few minutes and try again.");
  }
  const body = await readJson<{ idToken: unknown; challenge: unknown }>(req);
  if (!validChallenge(body.challenge)) {
    return authError(400, "This sign-in link is broken. Start again from the app.", "challenge");
  }
  const result = await verifyFirebaseIdToken(body.idToken);
  if (!result.ok) {
    if (result.reason === "unverified") {
      return authError(403, "Confirm your email first. We sent you a link.", "unverified");
    }
    if (result.reason === "config") return authError(503, "Sign-in isn’t switched on yet.", "config");
    return authError(401, "We couldn’t confirm that sign-in. Try again.", result.reason);
  }
  if (result.user.provider !== "google.com") {
    return authError(400, "Sign in with your email and password inside the app.", "use-password");
  }
  const code = issueHandoff(result.user, body.challenge);
  if (!code) return authError(503, "Sign-in isn’t switched on yet.", "config");
  return NextResponse.json({ ok: true, code }, { headers: NO_STORE });
}
