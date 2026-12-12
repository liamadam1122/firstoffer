import { NextResponse } from "next/server";
import { accountForSession, accountsConfigured } from "@/lib/auth/accounts";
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
  type SessionUser,
} from "@/lib/auth/session";

/** Who is signed in. Also slides an active session forward. */
export async function GET(req: Request) {
  const accounts = accountsConfigured() && sessionsConfigured();
  const google = firebaseConfigured() && sessionsConfigured();
  const configured = accounts || google;
  const session = sessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ configured, accounts, google, user: null }, { headers: NO_STORE });
  }
  if (session.user.provider === "password" && accounts && !(await stillValid(session.user, session.iat))) {
    // Deleted account, or the password changed on another device: sign this one out.
    const res = NextResponse.json({ configured, accounts, google, user: null }, { headers: NO_STORE });
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(req), maxAge: 0 });
    return res;
  }
  const res = NextResponse.json(
    { configured, accounts, google, user: publicUser(session.user) },
    { headers: NO_STORE },
  );
  if (session.stale) {
    const token = issueSession(session.user);
    if (token) res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req));
  }
  return res;
}

/** Swap a fresh Firebase ID token (Google sign-in) for a firstoffer session cookie. */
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
  // Email + password is firstoffer's own account system (/api/auth/login), so
  // one email never ends up as two different accounts.
  if (result.user.provider !== "google.com") {
    return authError(400, "Sign in with your email and password below.", "use-password");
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

async function stillValid(user: SessionUser, iat: number): Promise<boolean> {
  try {
    const account = await accountForSession(user);
    if (!account) return false;
    const changed = account.passwordChangedAt ? Math.floor(Date.parse(account.passwordChangedAt) / 1000) : 0;
    return !(changed > iat);
  } catch {
    // Store briefly unreachable: don't sign people out over it.
    return true;
  }
}
