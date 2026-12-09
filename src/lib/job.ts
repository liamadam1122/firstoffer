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

const NOT_TEEN =
  /\b(cdl|class\s*a\b|truck drivers?|tractor(?:\s|-)?trailer|internal audits?|inside sales|outside sales|commission|outreach|foreman|electrician|plumber|welder|hvac|mechanic)\b/i;

const FIRST =
  /\b(intern(?:ship)?s?|new[\s-]?grad|junior|trainee|apprentice|barista|cashier|crew member|team member|retail|stocker|stock associate|grocery|dishwasher|busser|busboy|server|host(?:ess)?|lifeguard|camp counselor|day camp|tutor|bagger|courtesy clerk|kitchen|cafe|café|coffee|bakery|baker|winkelmedewerker|fietskoerier|bezorger|bijbaan|\bbbl\b|stagiair|werkstudent|working student|sales associate|shop assistant|counter staff|concessions|usher|babysit(?:ter|ting)?|kennel|dog walker)\b/i;

/** A paid in-person first job or internship a teen can start. */
export function isFirstJobTitle(title: string): boolean {
  if (isUnpaidText(title) || isSeniorTitle(title) || NOT_TEEN.test(title)) return false;
  if (/\bdrivers?\b/i.test(title) && !/\b(bike|bicycle|fiets)\b/i.test(title)) return false;
  if (/\bengineer\b/i.test(title) && !/\bintern/i.test(title)) return false;
  return FIRST.test(title);
}
