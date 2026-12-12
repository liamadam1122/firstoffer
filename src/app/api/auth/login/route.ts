import { accountsConfigured, checkSignIn, normalizeEmail, sessionUserFor } from "@/lib/auth/accounts";
import { allowAuthAttempt, authError, readJson, signedIn } from "@/lib/auth/responses";
import { sameOrigin, sessionsConfigured } from "@/lib/auth/session";

/** Sign in with email and password. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That request came from another site.");
  if (!accountsConfigured() || !sessionsConfigured()) {
    return authError(503, "Accounts are being switched on. Try again in a few minutes.", "config");
  }
  if (!allowAuthAttempt(req, "login")) {
    return authError(429, "Too many tries. Wait a few minutes and try again.", "rate");
  }
  const body = await readJson<{ email: unknown; password: unknown }>(req);
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password.slice(0, 256) : "";
  if (!email || !password) return authError(400, "Type your email and password.", "missing");
  try {
    const result = await checkSignIn(email, password);
    if (result.ok) return signedIn(req, sessionUserFor(result.account));
    if (result.reason === "locked") {
      return authError(429, "Too many wrong passwords for this email. Wait 15 minutes and try again.", "locked");
    }
    return authError(401, "That email and password don’t match.", "wrong");
  } catch {
    return authError(503, "Sign-in is having trouble right now. Try again in a minute.", "store");
  }
}
