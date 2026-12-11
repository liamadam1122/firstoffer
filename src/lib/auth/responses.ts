import { NextResponse } from "next/server";
import { clientIp } from "@/lib/paid-access";
import { takeToken } from "@/lib/rate-limit";
import { SESSION_COOKIE, issueSession, sessionCookieOptions, type SessionUser } from "./session";

export const NO_STORE = { "Cache-Control": "no-store" } as const;

export function authError(status: number, error: string, code?: string) {
  return NextResponse.json({ ok: false, error, code }, { status, headers: NO_STORE });
}

/** 30 auth attempts per IP per 10 minutes, per server instance. */
export function allowAuthAttempt(req: Request, bucket: string): boolean {
  return takeToken(`auth:${bucket}:${clientIp(req)}`, 30, 10 * 60 * 1000);
}

/** Public view of the account: what the page may show. Never the uid. */
export function publicUser(user: SessionUser) {
  return { email: user.email, name: user.name, picture: user.picture, provider: user.provider };
}

export function signedIn(req: Request, user: SessionUser) {
  const token = issueSession(user);
  if (!token) return authError(503, "Sign-in isn’t switched on yet.", "config");
  const res = NextResponse.json({ ok: true, user: publicUser(user) }, { headers: NO_STORE });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req));
  return res;
}

export async function readJson<T>(req: Request): Promise<Partial<T>> {
  try {
    const body = (await req.json()) as unknown;
    return body && typeof body === "object" ? (body as Partial<T>) : {};
  } catch {
    return {};
  }
}
