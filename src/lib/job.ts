export type JobKind = "role" | "help-wanted" | "volunteer";

export type JobType = "internship" | "new-grad" | "entry" | "help";

export type Job = {
  id: string;
  company: string;
  title: string;
  location: string;
  remote: boolean;
  /** Only set when the source posting states pay. Never invented. */
  payBand?: string;
  type: JobType;
  kind: JobKind;
  tags: string[];
  matchWhy: string;
  deadline: string;
  snippet: string;
  requirements: string[];
  applyUrl: string;
  /** Canonical posting / board URL used for verification. */
  sourceUrl: string;
  sourceName: string;
  accent: string;
  /** True when this card is a labeled demo fallback, not a live feed hit. */
  demoOnly?: boolean;
  lat?: number;
  lng?: number;
  distanceKm?: number;
  /** Load copied from the posting: hours, weeks, or side job. */
  effort?: string;
  /** Top of a stated weekly hour range. Omitted when the posting is silent. */
  statedHoursMax?: number;
  /** Distance in the unit they picked, when the posting has a public place. */
  travelLabel?: string;
  verifiedAt?: string;
};

export function companyAccent(name: string): string {
  const palette = [
    "#5B8A72",
    "#C47B5A",
    "#4F6F8C",
    "#8B6B4F",
    "#6A7F5A",
    "#7A5E78",
    "#3F6B63",
    "#A06B4F",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return palette[Math.abs(hash) % palette.length];
}

export function classifyTitle(title: string): JobType {
  const t = title.toLowerCase();
  if (/\bintern(ship)?\b/.test(t)) return "internship";
  if (
    /new[\s-]?grad|university grad|recent graduate|early[\s-]?career|campus/.test(
      t,
    )
  ) {
    return "new-grad";
  }
  return "entry";
}

export function isEarlyCareerTitle(title: string): boolean {
  const t = title.toLowerCase();
  // \bintern\b does not match "internal" / "international" (no boundary before "al"/"ational").
  if (/\bintern(?:ship)?s?\b/.test(t)) return true;
  return /\b(new[\s-]?grad|university|campus|early[\s-]?career|recent graduate)\b/.test(
    t,
  );
}

export function looksRemote(location: string): boolean {
  return /remote|anywhere|worldwide|distributed/i.test(location);
}

export function isSeniorTitle(title: string): boolean {
  return /\b(senior|staff|principal|director|head of|manager|phd|doctoral|teamleider|team lead|\blead\b|counsel|attorney|lawyer)\b/i.test(
    title,
  );
}

export function isUnpaidText(text: string): boolean {
  return /\bunpaid\b|\bvolunteer\b|vrijwillig/i.test(text);
}

/** Licensed trades, desk careers, and heavy driving — not a first job. */
const NOT_FIRST =
  /\b(cdl|class\s*[ab]\b|\botr\b|reefer|truck drivers?|tractor(?:\s|-)?trailer|internal audits?|capital markets?|product manag|software|engineer|developer|forward[\s-]?deployed|data scientist|inside sales|outside sales|commission|outreach|foreman|electrician|plumber|welder|hvac|mechanic|attorney|lawyer|counsel)\b/i;

/**
 * Walk-in first jobs: supermarket, barista, server, shop floor, light kitchen.
 * A bare “intern” or “new grad” is not enough — the title has to name this kind of work.
 */
const FIRST =
  /\b(barista|cashier|crew member|team member|retail|stocker|stock associate|grocery|supermarket|dishwasher|busser|busboy|busgirl|server|waiter|waitress|host(?:ess)?|food\s*runner|line\s*cook|prep\s*cook|kitchen\s*(?:helper|staff|hand)?|cafe|café|coffee|bakery|baker|deli|sandwich|sales associate|shop assistant|store\s+(?:associate|clerk|assistant|attendant)|counter staff|concessions|usher|bagger|courtesy clerk|car\s*wash|lot attendant|parking attendant|porter|attendant|detailer|lifeguard|camp counselor|day camp|tutor|babysit(?:ter|ting)?|kennel|dog walker|winkelmedewerker|fietskoerier|bezorger|bijbaan|\bbbl\b|bike\s+(?:courier|delivery)|bicycle\s+(?:courier|delivery)|pizza\s+delivery|food\s+delivery)\b/i;

/** A paid in-person first job a teen can walk into — shop, cafe, server, similar. */
export function isFirstJobTitle(title: string): boolean {
  if (isUnpaidText(title) || isSeniorTitle(title) || NOT_FIRST.test(title)) return false;
  if (/\bdrivers?\b/i.test(title) && !/\b(bike|bicycle|fiets|pizza|food)\b/i.test(title)) {
    return false;
  }
  return FIRST.test(title);
}
