import { NextResponse } from "next/server";
import { normalizeClientRef } from "@/lib/billing-auth";
import { findPublicEmails } from "@/lib/find-public-email";
import { clientIp, resolvePaidAccess } from "@/lib/paid-access";
import { takeToken } from "@/lib/rate-limit";

const NONE = "I couldn’t find a public email on the posting or their site.";
const LATER = "I couldn’t check their site just now.";
const SLOW = "Too many email lookups. Wait a minute and try again.";

export async function POST(req: Request) {
  let body: {
    sourceUrl?: unknown;
    company?: unknown;
    clientRef?: unknown;
    sessionId?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ to: "", foundOn: "", message: LATER }, { status: 400 });
  }
  const sourceUrl = typeof body.sourceUrl === "string" ? body.sourceUrl.trim() : "";
  const company = typeof body.company === "string" ? body.company.trim() : "";
  const clientRef = normalizeClientRef(body.clientRef);
  if (!sourceUrl || sourceUrl.length > 500 || !company || company.length > 80) {
    return NextResponse.json({ to: "", foundOn: "", message: LATER }, { status: 400 });
  }
  if (!clientRef) {
    return NextResponse.json({ to: "", foundOn: "", message: LATER }, { status: 401 });
  }

  const ip = clientIp(req);
  const okClient = takeToken(`email-find:ref:${clientRef}`, 6, 10 * 60 * 1000);
  const okIp = takeToken(`email-find:ip:${ip}`, 20, 10 * 60 * 1000);
  if (!okClient || !okIp) {
    return NextResponse.json({ to: "", foundOn: "", message: SLOW }, { status: 429 });
  }

  const access = await resolvePaidAccess({ clientRef, sessionId: body.sessionId, req });
  if (!access.paid) {
    return NextResponse.json(
      { to: "", foundOn: "", message: "Email lookup comes with the plan." },
      { status: 402 },
    );
  }

  try {
    const found = await findPublicEmails(sourceUrl, company);
    const best = found[0];
    if (!best) return NextResponse.json({ to: "", foundOn: "", message: NONE });
    return NextResponse.json({ to: best.to, foundOn: best.foundOn });
  } catch {
    return NextResponse.json({ to: "", foundOn: "", message: LATER }, { status: 502 });
  }
}
