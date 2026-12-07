import type { Job, JobKind } from "@/lib/job";
import type { HoursWanted, Lane, Profile } from "@/lib/types";

export type CardScore = {
  total: number;
  fit: number;
  pay: number | null;
  distance: number | null;
  help: string | null;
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

/** One short line when the posting asked for help. Normal jobs get nothing. */
export function helpLine(job: {
  kind: JobKind;
  title: string;
  snippet: string;
  matchWhy: string;
}): string | null {
  const blob = `${job.title}\n${job.snippet}\n${job.matchWhy}`;
  if (WANTED.test(blob)) return "Help wanted.";
  if (ASKED.test(blob)) return "They asked for help.";
  if (job.kind === "help-wanted") return "Help wanted.";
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

function minutesOf(job: Job): number | null {
  const match = job.travelLabel?.match(/~(\d+)\s*min/);
  if (!match) return null;
  const minutes = Number(match[1]);
  return Number.isFinite(minutes) ? minutes : null;
}

function distanceScore(job: Job, max: number | undefined): number | null {
  const minutes = minutesOf(job);
  if (minutes == null || !max) return null;
  return clamp(Math.round(100 - (minutes / max) * 30), 0, 100);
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

export function outOfTen(n: number): number {
  return clamp(Math.round(n / 10), 0, 10);
}

/** One number from fit and pay. Distance folds into fit when the trip is known. */
export function cardScore(
  job: Job,
  profile: Profile,
  liked: Set<string>,
  skipped: Set<string>,
): CardScore {
  const tags = new Set(job.tags);
  const likes = profile.likes ?? [];
  const will = profile.willDo ?? [];
  let fit = 46;
  if (textRelates(`${profile.hobbies || ""} ${profile.resumeText || ""}`, tags)) fit += 30;
  fit += Math.round(laneHits(likes, tags) * 24);
  fit += Math.round(laneHits(will, tags) * 16);
  fit += hoursAdjust(job, profile.hoursWanted);
  for (const tag of job.tags) {
    if (liked.has(tag)) fit += 4;
    if (skipped.has(tag)) fit -= 6;
  }
  fit = clamp(fit, 0, 100);

  const pay = payScore(job.payBand);
  const distance = distanceScore(job, profile.maxMinutes);
  const compatibility =
    distance == null ? fit : Math.round(fit * 0.75 + distance * 0.25);
  const total = pay == null ? compatibility : Math.round(compatibility * 0.6 + pay * 0.4);

  return {
    total: clamp(total, 0, 100),
    fit,
    pay,
    distance,
    help: helpLine(job),
  };
}
