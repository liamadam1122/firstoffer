import type { JobContact } from "@/lib/contact";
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
  /** When the ad was posted (ISO), from the job board. */
  postedAt?: string;
  /**
   * Nearby cafe/shop/bar from the map — not a public help-wanted ad.
   * Cards must show the no-public-poster disclaimer.
   */
  localPlace?: boolean;
  /** Public email or phone to apply to directly, from the posting or the map. */
  contact?: JobContact;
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

/**
 * Hands-on first jobs: cafe, restaurant floor, shop, supermarket.
 * A tech internship, a truck route, or an office role is not one of these.
 */
const FLOOR_JOB =
  /\b(?:baristas?|servers?|wait(?:er|ress)(?:es|s)?|bussers?|busboys?|hosts?|hostesses|dishwashers?|cashiers?|stockers?|baggers?|clerks?|supermarket|grocery|grocers?|retail|winkel(?:medewerker)?|kassamedewerker|vakkenvuller|horeca(?:medewerker)?|bediening|afwasser|fietskoerier|bezorger|bijbaan|crew members?|team members?|sales associates?|line cooks?|prep cooks?|cooks?|bakers?|deli|bakery|sandwich|pizza|café|cafe|coffee|food runners?|restaurant assistants?|counter help|counter staff|camarer[oa]s?|dependient[ae]s?|cajer[oa]s?|reponedor(?:a|es|as)?|ayudantes? de cocina|friegaplatos|panader[oa]s?|helader[oa]s?|personal de sala|auxiliar de tienda|serveis?|serveuses?|vendeurs?|vendeuses?|kellner(?:in)?|verkäufer(?:in)?|cameriere|commess[oa])\b/i;

const NOT_A_FLOOR_JOB =
  /\b(?:cdl|class a|otr|reefer|trucks?|truckers?|drivers?|engineers?|developers?|software|programmers?|analysts?|audit|accounting|attorneys?|lawyers?|nurses?|physicians?|pharmacists?|administrators?|admins?|technicians?|mechanics?|owner[- ]?ops?|commission|real estate|intern(?:ship)?s?|data scien(?:ce|tist)|showgirls?|strippers?|exotic dancers?|gentlemen'?s club|adult entertain|bartenders?|bartending|mixologists?|cocktail|barbacks?)\b/i;

/** Late-night and alcohol-bar shifts are not a school-friendly first job. */
const NOT_TEEN_HOURS =
  /\bnatt(?:skift)?\b|\bnachtschicht\b|\bnachts\b|\bnocturno\b|\blate[\s-]?night\b|\bovernight\b|\bafter[\s-]?hours\b|\bgraveyard\b|\bnight\s+shift\b|\bclosing\s+shift\b|\b\d{1,2}\s*(?::\d{2})?\s*(?:p\.?m\.?|pm)\s*[-–]\s*\d{1,2}/i;

/** More languages for Careerjet/Adzuna across Europe and Latin America. Unicode-aware word edges. */
const FLOOR_JOB_INTL =
  /(?<![\p{L}\p{N}])(?:meser[oa]s?|vendedor(?:a|es|as)?|auxiliar de cocina|garçom|garçons|garçonete|empregad[oa] de mesa|atendente|balconista|operador(?:a)? de caixa|repositor(?:a)?|caissi(?:er|ère)s?|équipi(?:er|ère)s?|employée? polyvalente?|aushilfen?|servicekr(?:a|ä)ft(?:e)?|servicemitarbeiter(?:in)?|verkaufsmitarbeiter(?:in)?|verkaufshilfen?|verkäufer(?:in)?|küchenhilfen?|spülkr(?:a|ä)ft(?:e)?|spülhilfen?|bäckereiverkäufer(?:in)?|bäckereifachverkäufer(?:in)?|fachverkäufer(?:in)?|regalauffüller(?:in)?|warenverräumer(?:in)?|minijobber(?:in)?|kassierer(?:in)?|bedienung|cassier[ea]|kelner(?:ka)?|sprzedawc(?:a|y)|sprzedawczyni|kasjer(?:ka)?|servitör|servitris|servis|serveringspersonal|butiksbiträde|butikssäljare|butiksmedarbetare|kassabiträde|kassapersonal|kassamedarbetare|restaurangbiträde|restaurangmedarbetare|restaurangpersonal|serveringspersonal|caf(?:é|e)biträde|kaf(?:é|e)biträde|konditoribiträde|köksbiträde|caf(?:é|e)medarbetare|frukostvärd(?:inna)?|diskare|tjener|ekspedient|butiksassistent|kassemedarbejder|opvasker|servitør|butikkmedarbeider|kassamedarbeider|oppvasker|tarjoilija|myyjä|číšník|číšnice|servírka|prodavač(?:ka)?|pokladní|čašník|čašníčka|predavač(?:ka)?|pokladník|pokladníčka|pincér|eladó|pénztáros|felszolgáló|офіціант(?:ка)?|продав(?:ець|чиня)|касир(?:ка)?|бариста)(?![\p{L}\p{N}])/iu;

export function isFirstJobTitle(title: string, company = ""): boolean {
  const blob = `${title}\n${company}`;
  if (!title.trim()) return false;
  if (isUnpaidText(blob) || isSeniorTitle(title)) return false;
  if (NOT_A_FLOOR_JOB.test(blob)) return false;
  if (NOT_TEEN_HOURS.test(title)) return false;
  return FLOOR_JOB.test(title) || FLOOR_JOB_INTL.test(title);
}

/** The first first-job role a piece of text names ("camarero", "Verkäufer"…), or null. */
export function firstJobRole(text: string): string | null {
  const hit = text.match(FLOOR_JOB) || text.match(FLOOR_JOB_INTL);
  if (!hit) return null;
  const word = hit[0].trim();
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}
