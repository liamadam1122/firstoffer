import { NextResponse } from "next/server";
import {
  DEV_COOKIE,
  DEV_COOKIE_MAX_AGE_S,
  devCodeMatches,
  devCookieOptions,
  hasDevAccess,
  issueDevToken,
} from "@/lib/dev-access";
import { clientIp } from "@/lib/paid-access";
import { takeToken } from "@/lib/rate-limit";

const HOUR = 60 * 60 * 1000;
const WRONG = "That code isn’t valid.";
const SLOW = "Too many tries. Wait an hour and try again.";

/** Wrong answers wait a moment, so guessing is slow even within the limits. */
function pause(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  // Strict: 5 tries per IP per hour, 40 per hour for everyone on this server.
  const okIp = takeToken(`dev-access:ip:${ip}`, 5, HOUR);
  const okAll = okIp && takeToken("dev-access:all", 40, HOUR);
  if (!okIp || !okAll) {
    return NextResponse.json({ ok: false, error: SLOW }, { status: 429 });
  }

  let code: unknown;
  try {
    const body = (await req.json()) as { code?: unknown };
    code = body?.code;
  } catch {
    code = undefined;
  }

  if (!devCodeMatches(code)) {
    await pause(800);
    return NextResponse.json({ ok: false, error: WRONG }, { status: 401 });
  }

  const token = issueDevToken();
  if (!token) {
    return NextResponse.json({ ok: false, error: WRONG }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, plan: "monthly" });
  res.cookies.set(DEV_COOKIE, token, devCookieOptions(DEV_COOKIE_MAX_AGE_S));
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/** Is this device unlocked by the developer code? */
export async function GET(req: Request) {
  return NextResponse.json(
    { active: hasDevAccess(req) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Lock this device again. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DEV_COOKIE, "", devCookieOptions(0));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
