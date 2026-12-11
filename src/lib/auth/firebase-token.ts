import { createRemoteJWKSet, decodeJwt, jwtVerify, type JWTPayload } from "jose";
import { cleanUser, type SessionUser } from "./session";

/**
 * Checks a Firebase ID token with Google's public keys. Needs only the
 * project id, no service-account key, so there is no private key to leak.
 */

const JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

/** Tokens older than this can't be swapped for a session: sign in again. */
const MAX_SIGN_IN_AGE_S = 60 * 60;

export function firebaseProjectId(): string | null {
  const id = (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim();
  return /^[a-z0-9-]{4,40}$/.test(id) ? id : null;
}

export function firebaseConfigured(): boolean {
  return firebaseProjectId() != null;
}

/** Local testing only: the Firebase Auth emulator signs nothing. Never on Vercel. */
function emulatorMode(): boolean {
  return Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST) && !process.env.VERCEL && process.env.FIREBASE_ALLOW_EMULATOR === "1";
}

export type VerifyResult =
  | { ok: true; user: SessionUser }
  | { ok: false; reason: "config" | "invalid" | "unverified" | "stale" };

export async function verifyFirebaseIdToken(
  idToken: unknown,
  nowMs = Date.now(),
  /** Sensitive actions (delete account) pass a shorter window: a sign-in from just now. */
  maxSignInAgeS = MAX_SIGN_IN_AGE_S,
): Promise<VerifyResult> {
  const projectId = firebaseProjectId();
  if (!projectId) return { ok: false, reason: "config" };
  if (typeof idToken !== "string" || idToken.length < 20 || idToken.length > 8192) {
    return { ok: false, reason: "invalid" };
  }

  let claims: JWTPayload;
  try {
    if (emulatorMode()) {
      claims = decodeJwt(idToken);
      if (claims.iss !== `https://securetoken.google.com/${projectId}` || claims.aud !== projectId) {
        return { ok: false, reason: "invalid" };
      }
    } else {
      jwks ??= createRemoteJWKSet(new URL(JWKS_URL), { cooldownDuration: 30_000, cacheMaxAge: 6 * 60 * 60_000 });
      const verified = await jwtVerify(idToken, jwks, {
        algorithms: ["RS256"],
        issuer: `https://securetoken.google.com/${projectId}`,
        audience: projectId,
        currentDate: new Date(nowMs),
        clockTolerance: 30,
      });
      claims = verified.payload;
    }
  } catch {
    return { ok: false, reason: "invalid" };
  }

  const now = Math.floor(nowMs / 1000);
  const authTime = typeof claims.auth_time === "number" ? claims.auth_time : NaN;
  if (!Number.isFinite(authTime) || authTime > now + 30) return { ok: false, reason: "invalid" };
  if (typeof claims.exp === "number" && claims.exp <= now) return { ok: false, reason: "invalid" };
  if (now - authTime > maxSignInAgeS) return { ok: false, reason: "stale" };

  const firebase = (claims.firebase ?? {}) as { sign_in_provider?: unknown };
  const provider = typeof firebase.sign_in_provider === "string" ? firebase.sign_in_provider : "";
  if (provider !== "google.com" && provider !== "password") return { ok: false, reason: "invalid" };
  // Every account has a confirmed email: Google confirms it, email accounts
  // click the link we send. Stripe and the saved plan hang off that address.
  if (claims.email_verified !== true) return { ok: false, reason: "unverified" };

  const user = cleanUser({
    uid: typeof claims.sub === "string" ? claims.sub : "",
    email: typeof claims.email === "string" ? claims.email : "",
    name: typeof claims.name === "string" ? claims.name : null,
    picture: typeof claims.picture === "string" ? claims.picture : null,
    provider,
  });
  if (!user) return { ok: false, reason: "invalid" };
  return { ok: true, user };
}
