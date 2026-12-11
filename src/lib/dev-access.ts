import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Developer unlock. The code lives only in the DEV_ACCESS_CODE env var on the
 * server: it is never in the repo and never sent to the browser. A correct code
 * sets a signed, httpOnly cookie that the paid checks accept as the full plan.
 * Changing or removing DEV_ACCESS_CODE invalidates every cookie at once.
 */

export const DEV_COOKIE = "fo_dev";
/** How long one unlock lasts on a device. */
export const DEV_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 180;
const MAX_CODE_LENGTH = 128;

function configuredCode(): string | null {
  const raw = process.env.DEV_ACCESS_CODE;
  if (typeof raw !== "string") return null;
  const code = raw.trim();
  return code ? code : null;
}

export function devAccessConfigured(): boolean {
  return configuredCode() != null;
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/** Constant-time check of a typed code against DEV_ACCESS_CODE. */
export function devCodeMatches(input: unknown): boolean {
  const code = configuredCode();
  if (!code || typeof input !== "string") return false;
  const typed = input.trim();
  if (!typed || typed.length > MAX_CODE_LENGTH) return false;
  // Case-insensitive like any discount code. Hash both sides so lengths match
  // and timing says nothing about the code.
  return timingSafeEqual(sha256(typed.toUpperCase()), sha256(code.toUpperCase()));
}

function signingKey(code: string): Buffer {
  return sha256(`firstoffer-dev-access:v1:${code}`);
}

function sign(payload: string, code: string): string {
  return createHmac("sha256", signingKey(code)).update(payload).digest("base64url");
}

/** Cookie value: v1.<expiry unix seconds>.<hmac>. */
export function issueDevToken(nowMs = Date.now()): string | null {
  const code = configuredCode();
  if (!code) return null;
  const exp = Math.floor(nowMs / 1000) + DEV_COOKIE_MAX_AGE_S;
  const payload = `v1.${exp}`;
  return `${payload}.${sign(payload, code)}`;
}

export function verifyDevToken(token: string | null | undefined, nowMs = Date.now()): boolean {
  const code = configuredCode();
  if (!code || !token || token.length > 200) return false;
  const match = /^(v1\.(\d{1,12}))\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return false;
  const [, payload, expRaw, sig] = match;
  if (Number(expRaw) * 1000 <= nowMs) return false;
  const expected = Buffer.from(sign(payload, code));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    const value = part.slice(eq + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return null;
}

/** True when this request carries a valid developer unlock cookie. */
export function hasDevAccess(req: Request | null | undefined): boolean {
  if (!req) return false;
  return verifyDevToken(readCookie(req, DEV_COOKIE));
}

export function devCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
