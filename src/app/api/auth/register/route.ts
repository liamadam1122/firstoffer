import {
  accountsConfigured,
  createAccount,
  normalizeEmail,
  normalizeName,
  passwordProblem,
  sessionUserFor,
} from "@/lib/auth/accounts";
import { allowAuthAttempt, authError, readJson, signedIn } from "@/lib/auth/responses";
import { sameOrigin, sessionsConfigured } from "@/lib/auth/session";

/** Make an account with name, email and password, and sign in. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That request came from another site.");
  if (!accountsConfigured() || !sessionsConfigured()) {
    return authError(503, "Accounts are being switched on. Try again in a few minutes.", "config");
  }
  if (!allowAuthAttempt(req, "register")) {
    return authError(429, "Too many tries. Wait a few minutes and try again.", "rate");
  }
  const body = await readJson<{ name: unknown; email: unknown; password: unknown }>(req);
  const name = normalizeName(body.name);
  if (!name) return authError(400, "Add your full name. It signs your applications.", "name");
  const email = normalizeEmail(body.email);
  if (!email) return authError(400, "That email doesn’t look right.", "email");
  const problem = passwordProblem(body.password);
  if (problem) return authError(400, problem, "password");
  try {
    const account = await createAccount(email, name, body.password as string);
    if (!account) {
      return authError(409, "There’s already an account with that email. Sign in instead.", "exists");
    }
    return signedIn(req, sessionUserFor(account));
  } catch {
    return authError(503, "We couldn’t make the account right now. Try again in a minute.", "store");
  }
}
