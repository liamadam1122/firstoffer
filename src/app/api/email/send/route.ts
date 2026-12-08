import { NextResponse } from "next/server";
import { isEmail, tidyEmail } from "@/lib/email";
import { findPublicEmails } from "@/lib/find-public-email";
import { MailError, sendLetter } from "@/lib/send-mail";

const NONE = "I couldn’t find a public email on the posting or their site.";
const NOT_PUBLIC = "That address isn’t on the posting or their site.";
const UNREACHABLE = "The letter didn’t send. I couldn’t reach their mail server.";
const REFUSED = "The letter didn’t send. Their mail server refused it.";
const LATER = "I couldn’t check their site just now.";

function plain(input: {
  sent: boolean;
  message?: string;
  foundOn?: string;
  status?: number;
}) {
  return NextResponse.json(
    {
      sent: input.sent,
      message: input.sent ? "Sent." : input.message,
      foundOn: input.foundOn || "",
    },
    { status: input.status ?? 200 },
  );
}

export async function POST(req: Request) {
  let body: {
    sourceUrl?: unknown;
    company?: unknown;
    to?: unknown;
    subject?: unknown;
    body?: unknown;
    fromName?: unknown;
    photo?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return plain({ sent: false, message: LATER, status: 400 });
  }

  const sourceUrl = typeof body.sourceUrl === "string" ? body.sourceUrl.trim() : "";
  const company = typeof body.company === "string" ? body.company.trim() : "";
  const to = typeof body.to === "string" ? tidyEmail(body.to).toLowerCase() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const letter = typeof body.body === "string" ? body.body.trim() : "";
  const fromName = typeof body.fromName === "string" ? body.fromName.trim().slice(0, 80) : "";
  const photo = typeof body.photo === "string" ? body.photo : undefined;

  if (!sourceUrl || sourceUrl.length > 500 || !company || company.length > 80) {
    return plain({ sent: false, message: LATER, status: 400 });
  }
  if (!subject || subject.length > 200 || !letter || letter.length > 8000) {
    return plain({ sent: false, message: LATER, status: 400 });
  }

  let found: { to: string; foundOn: string }[];
  try {
    found = await findPublicEmails(sourceUrl, company);
  } catch {
    return plain({ sent: false, message: LATER, status: 502 });
  }

  if (!found.length) return plain({ sent: false, message: NONE });
  const match = found.find((item) => item.to === to);
  if (!to || !isEmail(to) || !match) return plain({ sent: false, message: NOT_PUBLIC });

  try {
    await sendLetter({
      fromName: fromName || "Applicant",
      to: match.to,
      subject,
      body: letter,
      photo,
    });
  } catch (err) {
    const refused = err instanceof MailError && err.reason === "refused";
    return plain({
      sent: false,
      message: refused ? REFUSED : UNREACHABLE,
      foundOn: match.foundOn,
    });
  }

  return plain({ sent: true, foundOn: match.foundOn });
}
