import { statedEffort } from "@/lib/effort";
import { companyAccent, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import type { Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { isoDate, kmFrom, plain, tagsFor, tooOld } from "@/lib/sources/shared";

/**
 * Germany's federal job board (Bundesagentur für Arbeit, "Jobbörse").
 * Public API with a published client id, no sign-up:
 * https://github.com/bundesAPI/jobsuche-api
 * Every ad has a real map pin, so distance is measured, not guessed.
 */

const BASE =
  process.env.ARBEITSAGENTUR_API_BASE ||
  "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service";
const CLIENT_ID = "jobboerse-jobsuche";

const WORDS = ["Kellner", "Verkäufer", "Aushilfe", "Barista", "Servicekraft", "Kassierer"];

type BaHit = {
  refnr?: string;
  titel?: string;
  beruf?: string;
  arbeitgeber?: string;
  aktuelleVeroeffentlichungsdatum?: string;
  eintrittsdatum?: string;
  externeUrl?: string | null;
  arbeitsort?: {
    plz?: string | number;
    ort?: string;
    strasse?: string;
    koordinaten?: { lat?: number; lon?: number };
  };
};

export function arbeitsagenturCovers(countryCode?: string): boolean {
  return countryCode?.toLowerCase() === "de";
}

async function search(word: string, place: string, km: number): Promise<BaHit[]> {
  const params = new URLSearchParams({
    was: word,
    wo: place,
    umkreis: String(Math.min(200, Math.max(1, Math.ceil(km)))),
    angebotsart: "1",
    veroeffentlichtseit: "30",
    size: "50",
    page: "1",
  });
  try {
    const res = await fetchRetry(
      `${BASE}/pc/v4/app/jobs?${params}`,
      {
        headers: { "X-API-Key": CLIENT_ID, Accept: "application/json" },
        next: { revalidate: 60 * 30 },
      },
      9000,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { stellenangebote?: BaHit[] };
    return Array.isArray(data.stellenangebote) ? data.stellenangebote : [];
  } catch {
    return [];
  }
}

export async function loadArbeitsagentur(opts: {
  origin: Pin;
  maxKm: number;
  place: string;
  countryCode?: string;
}): Promise<Job[]> {
  if (!arbeitsagenturCovers(opts.countryCode) || !opts.place) return [];
  const batches = await Promise.all(WORDS.map((word) => search(word, opts.place, opts.maxKm)));
  const seen = new Set<string>();
  const out: Job[] = [];
  for (const hit of batches.flat()) {
    const refnr = (hit.refnr || "").trim();
    const title = plain(hit.titel || hit.beruf);
    const company = plain(hit.arbeitgeber);
    if (!refnr || !title || !company || seen.has(refnr)) continue;
    seen.add(refnr);
    if (!isFirstJobTitle(title, company) || isUnpaidText(title)) continue;
    const lat = Number(hit.arbeitsort?.koordinaten?.lat);
    const lng = Number(hit.arbeitsort?.koordinaten?.lon);
    const distanceKm = kmFrom(opts.origin, lat, lng);
    if (distanceKm == null || distanceKm > opts.maxKm) continue;
    const postedAt = isoDate(hit.aktuelleVeroeffentlichungsdatum);
    if (tooOld(postedAt)) continue;
    const town = [hit.arbeitsort?.plz, hit.arbeitsort?.ort].filter(Boolean).join(" ");
    const location = [plain(hit.arbeitsort?.strasse), town].filter(Boolean).join(", ") || opts.place;
    const external = (hit.externeUrl || "").trim();
    const url = /^https:\/\//.test(external)
      ? external
      : `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(refnr)}`;
    const { effort, statedHoursMax } = statedEffort(title, "");
    const minijob = /minijob|aushilfe|teilzeit|werkstudent/i.test(title);
    out.push({
      id: `ba-${refnr}`,
      company,
      title,
      location,
      remote: false,
      type: "entry",
      kind: "role",
      tags: tagsFor(title),
      effort: effort || (minijob ? (/teilzeit/i.test(title) ? "Part-time" : "Side job") : undefined),
      statedHoursMax,
      matchWhy: "It’s a first job.",
      deadline: "see posting",
      snippet: `${title} at ${company}, ${town || opts.place}.`,
      requirements: ["The posting has the details."],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "Arbeitsagentur",
      postedAt,
      accent: companyAccent(company),
      lat,
      lng,
      distanceKm,
      verifiedAt: new Date().toISOString().slice(0, 10),
    });
  }
  return out;
}
