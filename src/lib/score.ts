import { toKm } from "@/lib/distance";
import type { Job, JobKind } from "@/lib/job";
import type { HoursWanted, Lane, Profile } from "@/lib/types";
import { tasteFit, type Facet, type Taste } from "@/lib/taste";

export type CardScore = {
  total: number;
  fit: number;
  pay: number | null;
  distance: number | null;
  help: string | null;
  /** Subscribers: short reasons this card is in their deck. Empty otherwise. */
  why: string[];
  /** Kind of card, used to keep the deck varied. */
  kind: Facet | null;
};

const WANTED = /\bhelp[-\s]?wanted\b/i;
const ASKED =
  /\b(?:looking for help|asking for help|needed help|need help with|we need help)\b/i;

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function isHelpPosting(title: string, text: string): boolean {
  const blob = `${title}\n${text}`;
  return WANTED.test(blob) || ASKED.test(blob);
}

/** One short line when the posting itself asked for help. */
export function helpLine(job: {
  kind: JobKind;
  title: string;
  snippet: string;
  matchWhy: string;
}): string | null {
  const blob = `${job.title}\n${job.snippet}`;
  if (WANTED.test(blob) || ASKED.test(blob)) return "They asked for help.";
  return null;
}

function parseMoney(token: string): number | null {
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(token)) return Number(token.replace(/,/g, ""));
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(token)) {
    return Number(token.replace(/\./g, "").replace(",", "."));
  }
  if (/^\d+,\d{1,2}$/.test(token)) return Number(token.replace(",", "."));
  if (/^\d+(\.\d+)?$/.test(token)) return Number(token);
  return null;
}

function hourlyFromPay(payBand: string | undefined): number | null {
  if (!payBand) return null;
  const nums = [...payBand.matchAll(/\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/g)]
    .map((match) => parseMoney(match[0]))
    .filter((n): n is number => n != null && n > 0);
  if (!nums.length) return null;
  const mid = (Math.min(...nums) + Math.max(...nums)) / 2;
  if (/\/\s*hr|\bper hour\b|\bhourly\b/i.test(payBand)) return mid;
  if (/\/\s*mo|\bper month\b|\bmonthly\b/i.test(payBand)) return mid / 173;
  if (/\/\s*yr|\bper year\b|\bannually\b|\ba year\b/i.test(payBand)) return mid / 2080;
  if (mid <= 80) return mid;
  return null;
}

function payScore(payBand: string | undefined): number | null {
  const hourly = hourlyFromPay(payBand);
  if (hourly == null || hourly <= 0) return null;
  return clamp(Math.round((Math.min(hourly, 30) / 30) * 100), 1, 100);
}

function distanceScore(job: Job, maxKm: number | null): number | null {
  if (job.distanceKm == null || maxKm == null || maxKm <= 0) return null;
  const ratio = Math.min(1, job.distanceKm / maxKm);
  return clamp(Math.round(100 * (1 - ratio)), 0, 100);
}

function hoursAdjust(job: Job, wanted: HoursWanted | undefined): number {
  const hours = job.statedHoursMax;
  const effort = job.effort || "";
  if (wanted === "few") {
    if (/side job|15–25|3 days/.test(effort)) return 12;
    if (hours != null && hours <= 20) return 12;
    if (hours != null && hours >= 32) return -12;
    if (/internship/i.test(effort)) return 4;
  }
  if (wanted === "shifts") {
    if (hours != null && hours <= 25) return 10;
    if (/side job|internship/i.test(effort)) return 6;
    if (hours != null && hours >= 40) return -8;
  }
  if (wanted === "part") {
    if (hours != null && hours <= 32) return 8;
    if (hours != null && hours >= 40) return -6;
  }
  return 0;
}

function laneHits(lanes: Lane[], tags: Set<string>) {
  if (!lanes.length) return 0;
  return lanes.filter((id) => tags.has(id)).length / lanes.length;
}

const TAG_WORDS: Record<string, string[]> = {
  food: ["cook", "cooking", "barista", "cafe", "café", "kitchen", "food", "bake", "baking", "restaurant", "coffee"],
  bikes: ["bike", "bikes", "cycling", "bicycle", "courier"],
  shops: ["shop", "retail", "cashier"],
  design: ["design", "figma", "drawing"],
  code: ["code", "coding", "software", "programming"],
  numbers: ["excel", "finance", "accounting"],
  people: ["customer", "hosting", "tutor", "teaching"],
  outdoors: ["outdoor", "outdoors", "hiking", "garden"],
};

function textRelates(text: string, tags: Set<string>): boolean {
  const hay = text.toLowerCase();
  if (!hay.trim()) return false;
  for (const tag of tags) {
    const words = TAG_WORDS[tag];
    if (!words) continue;
    if (words.some((word) => hay.includes(word))) return true;
  }
  return false;
}

const PERSON_JOB: { person: RegExp; job: RegExp }[] = [
  {
    person: /\b(bak\w*|cook\w*|kitchen|pastry|cafe|coffee)\b/i,
    job: /\b(bak\w*|cook\w*|kitchen|cafe|coffee|barista|dish|food|restaurant|deli|prep|server|host)\b/i,
  },
  {
    person: /\b(babysit\w*|nanny|child\w*)\b/i,
    job: /\b(babysit\w*|nanny|child\w*|kids?|camp|tutor|daycare)\b/i,
  },
  {
    person: /\b(soccer|sport\w*|coach)\b/i,
    job: /\b(soccer|sport\w*|coach|camp|gym|rec)\b/i,
  },
];

/** Their hobbies and what they’ve done, against the words on the posting. */
function relatesToThem(profile: Profile, job: Job): boolean {
  const said = `${profile.hobbies || ""} ${profile.resumeText || ""}`;
  const posting = `${job.title} ${job.company} ${job.snippet} ${job.effort || ""} ${job.tags.join(" ")}`;
  if (textRelates(said, new Set(job.tags))) return true;
  return PERSON_JOB.some((pair) => pair.person.test(said) && pair.job.test(posting));
}

export function outOfTen(n: number): number {
  return clamp(Math.round(n / 10), 0, 10);
}

/** One number from fit and pay. Distance folds into fit when the trip is known. */
export function cardScore(
  job: Job,
  profile: Profile,
  liked: Set<string>,
  skipped: Set<string>,
  taste?: Taste,
): CardScore {
  const tags = new Set(job.tags);
  const likes = profile.likes ?? [];
  const will = profile.willDo ?? [];
  const personal = taste ? tasteFit(job, taste) : null;
  // With a taste profile, the facets do the matching; the old keyword check is the fallback.
  let fit = personal
    ? 40 + personal.points + (personal.why.length ? 0 : relatesToThem(profile, job) ? 18 : 0)
    : relatesToThem(profile, job)
      ? 72
      : 28;
  fit += Math.round(laneHits(likes, tags) * 24);
  fit += Math.round(laneHits(will, tags) * 16);
  fit += hoursAdjust(job, profile.hoursWanted);
  for (const tag of personal ? [] : job.tags) {
    if (liked.has(tag)) fit += 4;
    if (skipped.has(tag)) fit -= 6;
  }
  fit = clamp(fit, 0, 100);

  const pay = payScore(job.payBand);
  const maxKm =
    profile.maxDistance && profile.distanceUnit
      ? toKm(profile.maxDistance, profile.distanceUnit)
      : null;
  const distance = distanceScore(job, maxKm);
  const compatibility =
    distance == null ? fit : Math.round(fit * 0.75 + distance * 0.25);
  const blended = pay == null ? compatibility : Math.round(compatibility * 0.6 + pay * 0.4);
  // Pay and closeness can pull a card down. They cannot make a weak fit look strong.
  const total = Math.min(fit, blended);

  return {
    total: clamp(total, 0, 100),
    fit,
    pay,
    distance,
    help: helpLine(job),
    why: personal?.why ?? [],
    kind: personal?.primary ?? null,
  };
}
