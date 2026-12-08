import { tidyEmail } from "@/lib/email";

export type AddressHit = {
  email: string;
  foundOn: string;
  /** True when the address was on the posting itself. */
  onPosting: boolean;
};

const EMAIL =
  /[A-Z0-9][A-Z0-9._%+-]{0,63}@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+/gi;

const JUNK_HOST =
  /(?:^|\.)(?:example\.(?:com|org|net)|email\.com|sentry\.io|wixpress\.com|schema\.org|googleapis\.com|gstatic\.com|cloudflare\.com|localhost|greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|linkedin\.com|facebook\.com|instagram\.com)$/i;

/** System mailboxes. A press or privacy address is not where an application goes. */
const SYSTEM =
  /^(?:no-?reply|do-?not-?reply|donotreply|privacy|legal|dpo|gdpr|abuse|security|postmaster|webmaster|press|media|partners?|partnerships?|marketing|newsletter|news|investors?|investor-relations|support|help|helpdesk|billing|invoices?|sales|sponsors?|pr|careers-out|unsubscribe|notifications?|alerts?)$/i;

const HIRING =
  /sollic|vacature|jobs?|career|hiring|recruit|human-resources|^hr$|apply|werken|talent|employment|werkstudent|hiring-team|jobs-team/i;

const CONTACT = /^(?:hello|hi|info|contact|office|team|enquiries|inquiries|mail|general|hola)$/i;

function localPart(email: string): string {
  return email.split("@")[0]?.split("+")[0]?.toLowerCase() ?? "";
}

function hostPart(email: string): string {
  return email.split("@")[1]?.toLowerCase() ?? "";
}

export function usableAddress(input: string): string | null {
  const email = tidyEmail(input).replace(/[),.;:]+$/, "").toLowerCase();
  if (!email || email.length > 120 || /\s/.test(email)) return null;
  const host = hostPart(email);
  const local = localPart(email);
  if (!local || !host || !host.includes(".")) return null;
  if (/\.(?:png|jpe?g|gif|svg|webp|css|js|woff2?)$/i.test(host)) return null;
  if (JUNK_HOST.test(host)) return null;
  if (SYSTEM.test(local)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function rank(hit: AddressHit): number {
  const local = localPart(hit.email);
  const hiring = HIRING.test(local);
  const contact = CONTACT.test(local);
  if (hit.onPosting && hiring) return 0;
  if (hit.onPosting) return 1;
  if (hiring) return 2;
  if (contact) return 3;
  return 9;
}

/**
 * Keep addresses a person could apply to.
 * On the posting, a named mailbox counts. Elsewhere, only a hiring or contact mailbox.
 */
export function pickPublicEmails(hits: AddressHit[]): AddressHit[] {
  const kept: AddressHit[] = [];
  const seen = new Set<string>();
  for (const hit of hits) {
    const email = usableAddress(hit.email);
    if (!email || seen.has(email)) continue;
    const local = localPart(email);
    const hiring = HIRING.test(local);
    const contact = CONTACT.test(local);
    if (!hit.onPosting && !hiring && !contact) continue;
    seen.add(email);
    kept.push({ ...hit, email });
  }
  kept.sort((a, b) => {
    const diff = rank(a) - rank(b);
    if (diff) return diff;
    return a.email < b.email ? -1 : 1;
  });
  return kept;
}

export function decodeEntities(html: string): string {
  return html
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*64;/g, "@")
    .replace(/&#x0*40;/gi, "@")
    .replace(/&nbsp;/gi, " ");
}

export function emailsIn(text: string): string[] {
  const decoded = decodeEntities(text);
  const found = new Set<string>();
  const mailto = /mailto:([^"'?\s>]+)/gi;
  let match: RegExpExecArray | null;
  while ((match = mailto.exec(decoded))) {
    const email = usableAddress(decodeURIComponent(match[1].replace(/&amp;/gi, "&")));
    if (email) found.add(email);
  }
  for (const raw of decoded.match(EMAIL) || []) {
    const email = usableAddress(raw);
    if (email) found.add(email);
  }
  return [...found];
}
