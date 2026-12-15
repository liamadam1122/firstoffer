import { emailsIn, usableAddress } from "@/lib/public-email";

/**
 * How to reach the place directly, when it is public: an email address from
 * the posting or the map listing, or a phone number for WhatsApp, SMS or a call.
 * Never guessed. Phone numbers are stored in international form (+34…) when
 * the country is known.
 */
export type JobContact = {
  email?: string;
  phone?: string;
  /** The listing names this number as their WhatsApp. */
  whatsapp?: boolean;
  /** Where the details came from, shown on the card. */
  from?: "posting" | "map";
};

export type Channel = "email" | "whatsapp" | "sms";

/** Calling codes for Europe, the UK and the Americas (our coverage). */
const CALLING: Record<string, string> = {
  ad: "376", al: "355", at: "43", ba: "387", be: "32", bg: "359", by: "375", ch: "41",
  cy: "357", cz: "420", de: "49", dk: "45", ee: "372", es: "34", fi: "358", fr: "33",
  gb: "44", gr: "30", hr: "385", hu: "36", ie: "353", is: "354", it: "39", li: "423",
  lt: "370", lu: "352", lv: "371", mc: "377", md: "373", me: "382", mk: "389", mt: "356",
  nl: "31", no: "47", pl: "48", pt: "351", ro: "40", rs: "381", se: "46", si: "386",
  sk: "421", sm: "378", ua: "380", va: "39", xk: "383",
  us: "1", ca: "1", mx: "52", gt: "502", sv: "503", hn: "504", ni: "505", cr: "506",
  pa: "507", cu: "53", do: "1", pr: "1", jm: "1", co: "57", ve: "58", ec: "593", pe: "51",
  bo: "591", cl: "56", ar: "54", uy: "598", py: "595", br: "55",
};

/** Countries whose numbers keep their leading 0 after the country code. */
const KEEPS_ZERO = new Set(["it", "va", "sm"]);

/** Where people text businesses by SMS more than WhatsApp. */
const SMS_FIRST = new Set(["us", "ca", "pr"]);

/**
 * A phone number in international form (+34912345678), or null when it is not
 * a plausible number. Without a country, only numbers that already carry one
 * (+ or 00) are accepted.
 */
export function normalizePhone(raw: string, countryCode?: string): string | null {
  const first = raw.split(/[;,/]|\bor\b/i)[0] ?? "";
  const cleaned = first.replace(/\(0\)/g, "").replace(/[^\d+]/g, "");
  if (!cleaned) return null;
  let digits: string;
  if (cleaned.startsWith("+")) {
    digits = cleaned.slice(1).replace(/\+/g, "");
  } else if (cleaned.startsWith("00")) {
    digits = cleaned.slice(2);
  } else {
    const cc = (countryCode || "").toLowerCase();
    const code = CALLING[cc];
    if (!code) return null;
    let national = cleaned.replace(/\+/g, "");
    if (national.startsWith(code) && national.length >= code.length + 8) {
      digits = national;
    } else {
      if (code === "1" && national.length === 11 && national.startsWith("1")) {
        national = national.slice(1);
      } else if (!KEEPS_ZERO.has(cc) && national.startsWith("0")) {
        national = national.slice(1);
      }
      digits = `${code}${national}`;
    }
  }
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  return `+${digits}`;
}

/** Contact details from OpenStreetMap tags. */
export function contactFromTags(
  tags: Record<string, string>,
  countryCode?: string,
): JobContact | undefined {
  const mailRaw = tags["contact:email"] || tags.email || "";
  const email = mailRaw ? usableAddress(mailRaw.split(/[;,\s]/)[0] ?? "") : null;
  const wa = tags["contact:whatsapp"] || "";
  const phoneRaw =
    wa || tags["contact:mobile"] || tags.mobile || tags["contact:phone"] || tags.phone || "";
  const phone = phoneRaw ? normalizePhone(phoneRaw, countryCode) : null;
  if (!email && !phone) return undefined;
  return {
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(phone && wa ? { whatsapp: true } : {}),
    from: "map",
  };
}

// A number next to a word that says it is a phone, or one written with a country code.
const PHONE_CUE =
  /\b(?:tel(?:e?fono|efon)?|tlf|t[eé]l[eé]phone|phone|mobile|m[oó]vil|cell|call|ll[aá]ma(?:nos)?|whats\s?app|wa|sms|text)\.?\s*[:.]?\s*(\+?[\d][\d\s().-]{7,18}\d)/gi;
const PHONE_INTL = /(?:^|[^\d])((?:\+|00)[1-9][\d\s().-]{7,18}\d)/g;

/** Contact details written in a job ad's own text. */
export function contactFromText(text: string, countryCode?: string): JobContact | undefined {
  if (!text) return undefined;
  const email = emailsIn(text)[0];
  let phone: string | null = null;
  let whatsapp = false;
  for (const match of text.matchAll(PHONE_CUE)) {
    phone = normalizePhone(match[1], countryCode);
    if (phone) {
      whatsapp = /whats|wa\b/i.test(match[0]);
      break;
    }
  }
  if (!phone) {
    for (const match of text.matchAll(PHONE_INTL)) {
      phone = normalizePhone(match[1], countryCode);
      if (phone) break;
    }
  }
  if (!email && !phone) return undefined;
  return {
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(phone && whatsapp ? { whatsapp: true } : {}),
    from: "posting",
  };
}

export function canReach(job: { contact?: JobContact }): boolean {
  return Boolean(job.contact?.email || job.contact?.phone);
}

function countryOfPhone(phone: string): string | undefined {
  const digits = phone.replace(/^\+/, "");
  if (digits.startsWith("1")) return "us";
  return undefined;
}

/**
 * Which way to send first: email when there is an address (a proper letter),
 * otherwise WhatsApp, or SMS where people text businesses by SMS.
 */
export function bestChannel(contact: JobContact | undefined): Channel {
  if (contact?.email) return "email";
  if (contact?.phone) {
    if (contact.whatsapp) return "whatsapp";
    const cc = countryOfPhone(contact.phone);
    return cc && SMS_FIRST.has(cc) ? "sms" : "whatsapp";
  }
  return "email";
}

/** wa.me link with the message filled in. */
export function whatsappHref(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** sms: link with the message filled in. iPhone wants "&body", Android "?body". */
export function smsHref(phone: string, text: string, apple: boolean): string {
  const to = phone.replace(/[^\d+]/g, "");
  return `sms:${to}${apple ? "&" : "?"}body=${encodeURIComponent(text)}`;
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Gmail's compose window with everything filled in, for people with no mail app set up. */
export function gmailHref(input: { to: string; subject: string; body: string }): string {
  const params = new URLSearchParams({ view: "cm", fs: "1" });
  if (input.to.trim()) params.set("to", input.to.trim());
  if (input.subject.trim()) params.set("su", input.subject.trim());
  if (input.body.trim()) params.set("body", input.body.trim());
  return `https://mail.google.com/mail/?${params.toString()}`;
}
