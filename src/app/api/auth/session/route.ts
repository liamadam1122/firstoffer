import { NextResponse } from "next/server";
import { firebaseConfigured, verifyFirebaseIdToken } from "@/lib/auth/firebase-token";
import {
  NO_STORE,
  allowAuthAttempt,
  authError,
  publicUser,
  readJson,
  signedIn,
} from "@/lib/auth/responses";
import {
  SESSION_COOKIE,
  issueSession,
  sameOrigin,
  sessionCookieOptions,
  sessionFromRequest,
  sessionsConfigured,
} from "@/lib/auth/session";

/** Who is signed in. Also slides an active session forward. */
export async function GET(req: Request) {
  const configured = firebaseConfigured() && sessionsConfigured();
  const session = sessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ configured, user: null }, { headers: NO_STORE });
  }
  const res = NextResponse.json(
    { configured, user: publicUser(session.user) },
    { headers: NO_STORE },
  );
  if (session.stale) {
    const token = issueSession(session.user);
    if (token) res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req));
  }
  return res;
}

/** Swap a fresh Firebase ID token for a firstoffer session cookie. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That sign-in came from another site.");
  if (!allowAuthAttempt(req, "session")) {
    return authError(429, "Too many sign-in attempts. Wait a few minutes and try again.");
  }
  if (!sessionsConfigured() || !firebaseConfigured()) {
    return authError(503, "Sign-in isn’t switched on yet.", "config");
  }
  const body = await readJson<{ idToken: unknown }>(req);
  const result = await verifyFirebaseIdToken(body.idToken);
  if (!result.ok) {
    if (result.reason === "unverified") {
      return authError(403, "Confirm your email first. We sent you a link.", "unverified");
    }
    if (result.reason === "stale") {
      return authError(401, "That sign-in is too old. Sign in again.", "stale");
    }
    if (result.reason === "config") return authError(503, "Sign-in isn’t switched on yet.", "config");
    return authError(401, "We couldn’t confirm that sign-in. Try again.", "invalid");
  }
  return signedIn(req, result.user);
}

/** Sign out on this device. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That request came from another site.");
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(req), maxAge: 0 });
  return res;
}
