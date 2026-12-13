import type { Job } from "@/lib/job";

/**
 * Feed ranking shared by the server (first order) and the device (personal order).
 * The idea, like a good social feed: fresh, real, complete posts near you first,
 * the same job from two boards shown once, and never a wall of one employer.
 */

const DAY = 86_400_000;

function ageDays(job: Job, now = Date.now()): number | null {
  const t = job.postedAt ? Date.parse(job.postedAt) : NaN;
  return Number.isFinite(t) ? Math.max(0, (now - t) / DAY) : null;
}

/** 1 for today, sliding to ~0.1 at 30 days. Undated ads sit in the middle. */
export function freshness(job: Job, now = Date.now()): number {
  if (job.localPlace) return 0;
  const days = ageDays(job, now);
  if (days == null) return 0.4;
  if (days < 1) return 1;
  if (days < 3) return 0.85;
  if (days < 7) return 0.65;
  if (days < 14) return 0.4;
  if (days < 21) return 0.25;
  return 0.1;
}

/** True for ads posted in the last two days: worth a "new" stamp on the card. */
export function isNew(job: Job, now = Date.now()): boolean {
  const days = ageDays(job, now);
  return !job.localPlace && days != null && days < 2;
}

/** How much a card tells you before you tap: pay, hours, a real description, an exact spot. */
export function completeness(job: Job): number {
  let q = 0;
  if (job.payBand) q += 0.35;
  if (job.effort) q += 0.2;
  if (job.snippet && job.snippet.length > 120) q += 0.2;
  if (/\d/.test(job.location)) q += 0.1; // a street address, not just a town
  if (job.kind === "help-wanted") q += 0.15;
  return Math.min(1, q);
}

/**
 * Points added to a card's personal score when ordering the deck (never shown as
 * its score). A real ad clearly outranks a "may be hiring" place at the same fit.
 */
export function feedBoost(job: Job, now = Date.now()): number {
  if (job.localPlace) return 0;
  return 12 + Math.round(freshness(job, now) * 12) + Math.round(completeness(job) * 8);
}

/** Server-side first order for ads: near, fresh and complete, blended. */
export function adScore(job: Job, maxKm: number, now = Date.now()): number {
  const near = maxKm > 0 && typeof job.distanceKm === "number" ? 1 - Math.min(1, job.distanceKm / maxKm) : 0.5;
  return near * 45 + freshness(job, now) * 35 + completeness(job) * 20;
}

// ------------------------------------------------------------------ duplicates

const LEGAL =
  /\b(gmbh|ag|kg|ug|e\.?v\.?|ltd|limited|llc|inc|corp|plc|s\.?l\.?u?|s\.?a\.?|s\.?a\.?s|sarl|bv|b\.v\.|nv|ab|as|oy|sp\. z o\.o\.|srl|s\.r\.l\.|spa|co|company|group|holding)\b\.?/g;

function norm(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\((?:m|w|d|f|h|x|all genders?)(?:\s*[/|,]\s*(?:m|w|d|f|h|x))*\)/g, " ")
    .replace(/[/|].*$/, (m) => (m.length < 6 ? " " : m)) // "Verkäufer/in" -> "verkaufer"
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function companyKey(company: string): string {
  return norm(company.replace(/\./g, "")).replace(LEGAL, " ").replace(/\s+/g, " ").trim();
}

/** Same employer, same role, same town: one job, even when two boards carry it. */
export function sameJobKey(job: Job): string {
  return `${companyKey(job.company)}|${norm(job.title)}|${townOf(job.location)}`;
}

/** The town in a location line: the first part without a number, else the last part minus its postcode. */
function townOf(location: string): string {
  const parts = location.split(",").map((p) => p.trim()).filter(Boolean);
  const named = parts.find((p) => !/\d/.test(p));
  const pick = named ?? parts[parts.length - 1] ?? location;
  return norm(pick).replace(/\b\d+\b/g, " ").replace(/\s+/g, " ").trim();
}

const SOURCE_TRUST: Record<string, number> = {
  // Direct from the employer or a public employment service beats an aggregator copy.
  Arbeitsagentur: 3,
  Platsbanken: 3,
  Greenhouse: 3,
  SmartRecruiters: 3,
  Reed: 2,
  "Instagram ad": 2,
  "Facebook ad": 2,
  Adzuna: 1,
  Careerjet: 1,
  Jooble: 1,
};

function richness(job: Job): number {
  return (
    completeness(job) * 10 +
    (typeof job.lat === "number" ? 2 : 0) +
    (SOURCE_TRUST[job.sourceName] ?? 2)
  );
}

/** A street-level location ("Kastanienallee 1, 10435 Berlin"), normalized; null for a bare town. */
function streetKey(job: Job): string | null {
  return /\d/.test(job.location) ? norm(job.location) : null;
}

/**
 * Keep one card per real job: the richest copy, topped up with what the others knew.
 * Two ads from one chain at two different street addresses are two jobs.
 */
export function mergeDuplicates(jobs: Job[]): Job[] {
  const groups = new Map<string, Job[][]>();
  const order: Job[][] = [];
  for (const job of jobs) {
    const key = job.localPlace ? `place|${job.id}` : sameJobKey(job);
    const clusters = groups.get(key) ?? [];
    if (!groups.has(key)) groups.set(key, clusters);
    const street = streetKey(job);
    const home = clusters.find((cluster) => {
      if (!street) return true;
      const streets = cluster.map(streetKey).filter(Boolean);
      return !streets.length || streets.includes(street);
    });
    if (home) home.push(job);
    else {
      const cluster = [job];
      clusters.push(cluster);
      order.push(cluster);
    }
  }
  return order.map((list) => {
    if (list.length === 1) return list[0];
    const [best, ...rest] = [...list].sort((a, b) => richness(b) - richness(a));
    const newest = list
      .map((j) => j.postedAt)
      .filter((d): d is string => Boolean(d))
      .sort()
      .pop();
    return {
      ...best,
      payBand: best.payBand || rest.find((j) => j.payBand)?.payBand,
      effort: best.effort || rest.find((j) => j.effort)?.effort,
      statedHoursMax: best.statedHoursMax ?? rest.find((j) => j.statedHoursMax != null)?.statedHoursMax,
      postedAt: newest ?? best.postedAt,
      snippet:
        best.snippet.length >= 120
          ? best.snippet
          : (rest.find((j) => j.snippet.length > best.snippet.length)?.snippet ?? best.snippet),
    };
  });
}

// ------------------------------------------------------------------ variety

/**
 * Best first, but no run of the same employer or the same feed: a card loses
 * points for each recent card that shares its employer (strong) or its kind (light).
 * Stable for ties.
 */
export function varied<T>(
  items: { item: T; score: number; kind?: string | null; group?: string | null }[],
): T[] {
  const left = [...items];
  const out: T[] = [];
  const kinds: (string | null | undefined)[] = [];
  const groups: (string | null | undefined)[] = [];
  while (left.length) {
    let best = 0;
    let bestValue = -Infinity;
    for (let i = 0; i < left.length; i++) {
      const { score, kind, group } = left[i];
      let value = score;
      if (kind) {
        if (kinds[kinds.length - 1] === kind) value -= 9;
        if (kinds[kinds.length - 2] === kind) value -= 5;
        if (kinds[kinds.length - 3] === kind) value -= 3;
      }
      if (group) {
        for (let back = 1; back <= 5; back++) {
          if (groups[groups.length - back] === group) value -= back <= 2 ? 14 : 7;
        }
      }
      if (value > bestValue) {
        bestValue = value;
        best = i;
      }
    }
    const [picked] = left.splice(best, 1);
    out.push(picked.item);
    kinds.push(picked.kind);
    groups.push(picked.group);
  }
  return out;
}
