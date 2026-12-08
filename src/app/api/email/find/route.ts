import { NextResponse } from "next/server";
import { findPublicEmails } from "@/lib/find-public-email";

const NONE = "I couldn’t find a public email on the posting or their site.";
const LATER = "I couldn’t check their site just now.";

export async function POST(req: Request) {
  let body: { sourceUrl?: unknown; company?: unknown };
  try {
    body = (await req.json()) as { sourceUrl?: unknown; company?: unknown };
  } catch {
    return NextResponse.json({ to: "", foundOn: "", message: LATER }, { status: 400 });
  }
  const sourceUrl = typeof body.sourceUrl === "string" ? body.sourceUrl.trim() : "";
  const company = typeof body.company === "string" ? body.company.trim() : "";
  if (!sourceUrl || sourceUrl.length > 500 || !company || company.length > 80) {
    return NextResponse.json({ to: "", foundOn: "", message: LATER }, { status: 400 });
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
