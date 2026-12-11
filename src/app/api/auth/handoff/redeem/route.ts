import { allowAuthAttempt, authError, readJson, signedIn } from "@/lib/auth/responses";
import { redeemHandoff, sameOrigin } from "@/lib/auth/session";

/** Step 2: the app window proves it started this sign-in and gets the session. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return authError(403, "That sign-in came from another site.");
  if (!allowAuthAttempt(req, "redeem")) {
    return authError(429, "Too many sign-in attempts. Wait a few minutes and try again.");
  }
  const body = await readJson<{ code: unknown; verifier: unknown }>(req);
  const user = redeemHandoff(body.code, body.verifier);
  if (!user) {
    return authError(
      400,
      "That sign-in expired or was started somewhere else. Tap Continue with Google again.",
      "handoff",
    );
  }
  return signedIn(req, user);
}
