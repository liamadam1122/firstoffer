import { statedWage } from "@/lib/pay";
import { companyAccent, isFirstJobTitle, isUnpaidText, type Job } from "@/lib/job";
import type { Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";
import { isoDate, kmFrom, plain, tagsFor, tooOld } from "@/lib/sources/shared";

/**
 * Sweden's public employment service (Arbetsförmedlingen Platsbanken) through
 * the open JobTech JobSearch API. No key needed: https://jobsearch.api.jobtechdev.se
 * Searched by the visitor's own coordinates; every ad carries its workplace pin.
 */

const BASE = process.env.JOBTECH_API_BASE || "https://jobsearch.api.jobtechdev.se";
const WORDS = ["servitör", "butiksbiträde", "kassa", "barista", "restaurangbiträde", "diskare"];

type JtHit = {
  id?: string;
  headline?: string;
  webpage_url?: string;
  publication_date?: string;
  application_deadline?: string;
  description?: { text?: string };
  salary_description?: string | null;
  working_hours_type?: { label?: string | null } | null;
  employer?: { name?: string | null; workplace?: string | null };
  workplace_address?: {
    street_address?: string | null;
    city?: string | null;
    municipality?: string | null;
    coordinates?: [number, number] | null;
  };
};

export function jobtechCovers(countryCode?: string): boolean {
  return countryCode?.toLowerCase() === "se";
}

async function search(word: string, origin: Pin, km: number): Promise<JtHit[]> {
  const params = new URLSearchParams({
    q: word,
    position: `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}`,
    "position.radius": String(Math.max(1, Math.ceil(km))),
    limit: "100",
    sort: "pubdate-desc",
  });
  try {
    const res = await fetchRetry(
      `${BASE}/search?${params}`,
      { headers: { Accept: "application/json" }, next: { revalidate: 60 * 30 } },
      9000,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { hits?: JtHit[] };
    return Array.isArray(data.hits) ? data.hits : [];
  } catch {
    return [];
  }
}

export async function loadJobtech(opts: {
  origin: Pin;
  maxKm: number;
  countryCode?: string;
}): Promise<Job[]> {
  if (!jobtechCovers(opts.countryCode)) return [];
  const batches = await Promise.all(WORDS.map((word) => search(word, opts.origin, opts.maxKm)));
  const seen = new Set<string>();
  const out: Job[] = [];
  for (const hit of batches.flat()) {
    const id = String(hit.id || "").trim();
    const title = plain(hit.headline);
    const workplace = plain(hit.employer?.workplace);
    const company = workplace || plain(hit.employer?.name);
    if (!id || !title || !company || seen.has(id)) continue;
    seen.add(id);
    const text = plain(hit.description?.text);
    if (!isFirstJobTitle(title, company) || isUnpaidText(`${title}\n${text.slice(0, 400)}`)) continue;
    // JobTech coordinates are [longitude, latitude].
    const coords = hit.workplace_address?.coordinates;
    const lng = Number(coords?.[0]);
    const lat = Number(coords?.[1]);
    const distanceKm = kmFrom(opts.origin, lat, lng);
    if (distanceKm == null || distanceKm > opts.maxKm) continue;
    const postedAt = isoDate(hit.publication_date);
    if (tooOld(postedAt)) continue;
    const url = (hit.webpage_url || "").trim() || `https://arbetsformedlingen.se/platsbanken/annonser/${id}`;
    if (!/^https:\/\//.test(url)) continue;
    const hours = (hit.working_hours_type?.label || "").toLowerCase();
    const town = plain(hit.workplace_address?.city || hit.workplace_address?.municipality);
    const street = plain(hit.workplace_address?.street_address);
    out.push({
      id: `jobtech-${id}`,
      company,
      title,
      location: [street, town].filter(Boolean).join(", ") || town || "Sweden",
      remote: false,
      payBand: statedWage(hit.salary_description || undefined),
      type: "entry",
      kind: "role",
      tags: tagsFor(title),
      effort: hours.startsWith("deltid") ? "Part-time" : hours.startsWith("heltid") ? "Full-time" : undefined,
      matchWhy: "It’s a first job.",
      deadline: hit.application_deadline ? hit.application_deadline.slice(0, 10) : "see posting",
      snippet: text.slice(0, 280) || `${title} at ${company}.`,
      requirements: ["The posting has the details."],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "Platsbanken",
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
