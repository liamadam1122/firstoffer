import { redisSecret } from "@/lib/redis";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Server-side sign-in session for firstoffer.
 *
 * Our own email + password accounts (lib/auth/accounts.ts), or Firebase for
 * Google when it's set up, prove who someone is. We check that once, then keep our own short,
 * signed, httpOnly cookie. Nothing in the browser can forge or read it, and
 * it works the same in the website, the PWA and the desktop/Android apps.
 */

export const SESSION_COOKIE = "fo_session";
/** A sign-in lasts 30 days and slides forward while the account is used. */
export const SESSION_MAX_AGE_S = 60 * 60 * 24 * 30;
/** Re-issue the cookie when it is older than this, so active people stay signed in. */
const SESSION_REFRESH_AFTER_S = 60 * 60 * 24;
/** One-time code that carries a browser sign-in back into the app. */
const HANDOFF_TTL_S = 5 * 60;

export type SessionUser = {
  uid: string;
  email: string;
  name: string | null;
  picture: string | null;
  /** "google.com" or "password". */
  provider: string;
};

type SessionPayload = SessionUser & { v: 1; iat: number; exp: number };

function rootSecret(): string | null {
  const own = process.env.AUTH_SECRET?.trim();
  if (own && own.length >= 32) return own;
  // No separate secret set: derive one from the Stripe secret key, which only
  // the server has. Rotating either one signs everybody out, which is fine.
  const stripe = process.env.STRIPE_SECRET_KEY?.trim();
  if (stripe) return `stripe-derived:${stripe}`;
  const store = redisSecret();
  if (store) return `redis-derived:${store}`;
  return null;
}

export function sessionsConfigured(): boolean {
  return rootSecret() != null;
}

function key(label: string): Buffer | null {
  const secret = rootSecret();
  if (!secret) return null;
  return createHash("sha256").update(`firstoffer:${label}:v1\u0000${secret}`, "utf8").digest();
}

function nowS(nowMs = Date.now()): number {
  return Math.floor(nowMs / 1000);
}

function hmac(payload: string, k: Buffer): string {
  return createHmac("sha256", k).update(payload).digest("base64url");
}

export function cleanUser(input: Partial<SessionUser>): SessionUser | null {
  const uid = typeof input.uid === "string" ? input.uid.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!uid || uid.length > 128 || !/^[\x21-\x7e]+$/.test(uid)) return null;
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const name =
    typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 80) : null;
  const picture =
    typeof input.picture === "string" && /^https:\/\/[^\s"'<>]+$/.test(input.picture)
      ? input.picture.slice(0, 500)
      : null;
  const provider =
    typeof input.provider === "string" && /^[a-z.]{2,30}$/.test(input.provider)
      ? input.provider
      : "password";
  return { uid, email, name, picture, provider };
}

/** Cookie value: s1.<base64url json>.<hmac>. */
export function issueSession(user: SessionUser, nowMs = Date.now()): string | null {
  const k = key("session");
  if (!k) return null;
  const iat = nowS(nowMs);
  const payload: SessionPayload = { ...user, v: 1, iat, exp: iat + SESSION_MAX_AGE_S };
  const body = `s1.${Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")}`;
  return `${body}.${hmac(body, k)}`;
}

export type ReadSession = { user: SessionUser; iat: number; stale: boolean };

export function readSessionToken(token: string | null | undefined, nowMs = Date.now()): ReadSession | null {
  const k = key("session");
  if (!k || !token || token.length > 4096) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "s1") return null;
  const body = `${parts[0]}.${parts[1]}`;
  const want = Buffer.from(hmac(body, k));
  const got = Buffer.from(parts[2]);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  let payload: Partial<SessionPayload>;
  try {
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as Partial<SessionPayload>;
  } catch {
    return null;
  }
  if (payload.v !== 1 || typeof payload.exp !== "number" || typeof payload.iat !== "number") return null;
  const now = nowS(nowMs);
  if (payload.exp <= now || payload.iat > now + 60) return null;
  const user = cleanUser(payload);
  if (!user) return null;
  return { user, iat: payload.iat, stale: now - payload.iat > SESSION_REFRESH_AFTER_S };
}

export function readCookie(req: Request | undefined, name: string): string | null {
  const header = req?.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

/** The signed-in person for this request, or null. */
export function sessionFromRequest(req: Request | undefined): ReadSession | null {
  return readSessionToken(readCookie(req, SESSION_COOKIE));
}

export function sessionUser(req: Request | undefined): SessionUser | null {
  return sessionFromRequest(req)?.user ?? null;
}

export function isHttps(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return new URL(req.url).protocol === "https:";
}

export function sessionCookieOptions(req: Request) {
  return {
    httpOnly: true,
    secure: isHttps(req),
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
  };
}

/**
 * Blocks cross-site form posts: a state-changing auth call must come from a
 * page on this same site. Requests with no Origin (old webviews) fall back to
 * Sec-Fetch-Site, then to the JSON content type browsers can't send cross-site
 * without a CORS preflight.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  return (req.headers.get("content-type") || "").toLowerCase().startsWith("application/json");
}

/* ------------------------------------------------------------------ */
/* App hand-off: Google sign-in happens in the system browser (Google   */
/* blocks it inside app windows), then a one-time code brings it back.  */
/* ------------------------------------------------------------------ */

type HandoffPayload = SessionUser & { ch: string; exp: number };

/** base64url(SHA-256(verifier)), the same as PKCE's S256. */
export function challengeFor(verifier: string): string {
  return createHash("sha256").update(verifier, "utf8").digest("base64url");
}

export function validChallenge(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function validVerifier(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43,128}$/.test(value);
}

/** Encrypted so the email inside isn't readable from a URL or browser history. */
export function issueHandoff(user: SessionUser, challenge: string, nowMs = Date.now()): string | null {
  const k = key("handoff");
  if (!k || !validChallenge(challenge)) return null;
  const payload: HandoffPayload = { ...user, ch: challenge, exp: nowS(nowMs) + HANDOFF_TTL_S };
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return `h1.${Buffer.concat([iv, ct, cipher.getAuthTag()]).toString("base64url")}`;
}

/** Only the app window that started the sign-in holds the verifier. */
export function redeemHandoff(code: unknown, verifier: unknown, nowMs = Date.now()): SessionUser | null {
  const k = key("handoff");
  if (!k || typeof code !== "string" || !code.startsWith("h1.") || code.length > 3000) return null;
  if (!validVerifier(verifier)) return null;
  let payload: Partial<HandoffPayload>;
  try {
    const raw = Buffer.from(code.slice(3), "base64url");
    if (raw.length < 12 + 16 + 2) return null;
    const decipher = createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(raw.length - 16));
    const pt = Buffer.concat([decipher.update(raw.subarray(12, raw.length - 16)), decipher.final()]);
    payload = JSON.parse(pt.toString("utf8")) as Partial<HandoffPayload>;
  } catch {
    return null;
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowS(nowMs)) return null;
  if (!validChallenge(payload.ch)) return null;
  const want = Buffer.from(payload.ch);
  const got = Buffer.from(challengeFor(verifier));
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return cleanUser(payload);
}
