import { statedEffort } from "@/lib/effort";
import { companyAccent, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import type { Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { isoDate, kmFrom, plain, tagsFor, tooOld } from "@/lib/sources/shared";

/**
 * Germany's federal job board (Bundesagentur für Arbeit, "Jobbörse").
 * Public API with a published client id, no sign-up (v4 endpoints now answer 403):
 * https://github.com/bundesAPI/jobsuche-api
 * Every ad has a real map pin, so distance is measured, not guessed.
 */

const BASE =
  process.env.ARBEITSAGENTUR_API_BASE ||
  "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service";
const CLIENT_ID = "jobboerse-jobsuche";

const WORDS = ["Kellner", "Verkäufer", "Aushilfe", "Barista", "Servicekraft", "Kassierer"];

/** One ad from /pc/v6/jobs (checked against the live API, 2026-12-13). */
type BaHit = {
  referenznummer?: string;
  stellenangebotsTitel?: string;
  hauptberuf?: string;
  firma?: string;
  datumErsteVeroeffentlichung?: string;
  veroeffentlichungszeitraum?: { von?: string };
  externeURL?: string | null;
  verguetungsangabe?: string;
  festgehalt?: number;
  arbeitszeitVollzeit?: boolean;
  arbeitszeitTeilzeitAbend?: boolean;
  arbeitszeitTeilzeitNachmittag?: boolean;
  arbeitszeitTeilzeitVormittag?: boolean;
  arbeitszeitTeilzeitFlexibel?: boolean;
  istGeringfuegigeBeschaeftigung?: boolean;
  homeofficemoeglich?: boolean;
  stellenlokationen?: {
    adresse?: {
      strasse?: string;
      hausnummer?: string;
      plz?: string;
      ort?: string;
      ortsteil?: string;
    };
    breite?: number;
    laenge?: number;
  }[];
};

function statedPay(hit: BaHit): string | undefined {
  const n = Number(hit.festgehalt);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const kind = (hit.verguetungsangabe || "").toUpperCase();
  const per = /STUNDE/.test(kind) ? "hr" : /MONAT/.test(kind) ? "mo" : /JAHR/.test(kind) ? "yr" : n < 100 ? "hr" : undefined;
  if (!per) return undefined;
  const fig = n < 100 ? n.toFixed(2).replace(".", ",").replace(/,00$/, "") : Math.round(n).toLocaleString("de-DE");
  return `€${fig} / ${per}`;
}

function effortOf(hit: BaHit): string | undefined {
  if (hit.istGeringfuegigeBeschaeftigung) return "Minijob";
  const part =
    hit.arbeitszeitTeilzeitAbend ||
    hit.arbeitszeitTeilzeitNachmittag ||
    hit.arbeitszeitTeilzeitVormittag ||
    hit.arbeitszeitTeilzeitFlexibel;
  if (part && hit.arbeitszeitVollzeit) return "Part-time or full-time";
  if (part) return "Part-time";
  if (hit.arbeitszeitVollzeit) return "Full-time";
  return undefined;
}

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
      `${BASE}/pc/v6/jobs?${params}`,
      {
        headers: { "X-API-Key": CLIENT_ID, Accept: "application/json" },
        next: { revalidate: 60 * 30 },
      },
      9000,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { ergebnisliste?: BaHit[] };
    return Array.isArray(data.ergebnisliste) ? data.ergebnisliste : [];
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
    const refnr = (hit.referenznummer || "").trim();
    const title = plain(hit.stellenangebotsTitel || hit.hauptberuf);
    const company = plain(hit.firma);
    if (!refnr || !title || !company || seen.has(refnr)) continue;
    seen.add(refnr);
    if (hit.homeofficemoeglich && !hit.stellenlokationen?.length) continue;
    if (!isFirstJobTitle(title, company) || isUnpaidText(title)) continue;
    // An ad can list several branches: take the one closest to them.
    let best: { km: number; spot: NonNullable<BaHit["stellenlokationen"]>[number] } | null = null;
    for (const spot of hit.stellenlokationen ?? []) {
      const km = kmFrom(opts.origin, Number(spot.breite), Number(spot.laenge));
      if (km != null && (!best || km < best.km)) best = { km, spot };
    }
    if (!best || best.km > opts.maxKm) continue;
    const postedAt = isoDate(hit.datumErsteVeroeffentlichung || hit.veroeffentlichungszeitraum?.von);
    if (tooOld(postedAt)) continue;
    const addr = best.spot.adresse ?? {};
    const street = [plain(addr.strasse), plain(addr.hausnummer)].filter(Boolean).join(" ");
    const town = [addr.plz, plain(addr.ort)].filter(Boolean).join(" ");
    const location = [street, town].filter(Boolean).join(", ") || opts.place;
    const external = (hit.externeURL || "").trim();
    const url = /^https:\/\//.test(external)
      ? external
      : `https://www.arbeitsagentur.de/jobsuche/jobdetail/${encodeURIComponent(refnr)}`;
    const { statedHoursMax } = statedEffort(title, "");
    const area = plain(addr.ortsteil) || plain(addr.ort) || opts.place;
    out.push({
      id: `ba-${refnr}`,
      company,
      title,
      location,
      remote: false,
      payBand: statedPay(hit),
      type: "entry",
      kind: "role",
      tags: tagsFor(title),
      effort: effortOf(hit),
      statedHoursMax,
      matchWhy: "It’s a first job.",
      deadline: "see posting",
      snippet: `${title} at ${company} in ${area}.`,
      requirements: ["The posting has the details."],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "Arbeitsagentur",
      postedAt,
      accent: companyAccent(company),
      lat: Number(best.spot.breite),
      lng: Number(best.spot.laenge),
      distanceKm: best.km,
      verifiedAt: new Date().toISOString().slice(0, 10),
    });
  }
  return out;
}
