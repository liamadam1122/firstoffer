import { formatDistance, type DistanceUnit } from "@/lib/distance";
import { companyAccent, type Job } from "@/lib/job";
import { haversineKm, type Pin } from "@/lib/nearby";
import { fetchRetry } from "@/lib/net";

/** Plain honesty: these are nearby places, not public help-wanted ads. */
export const LOCAL_PLACE_DISCLAIMER =
  "No public help-wanted poster was found for this place. It’s nearby and might hire — ask them.";

type NominatimHit = {
  place_id?: number;
  osm_type?: string;
  osm_id?: number;
  lat?: string;
  lon?: string;
  name?: string;
  display_name?: string;
  type?: string;
  class?: string;
};

type Kind = {
  query: string;
  title: string;
  tags: string[];
};

const KINDS: Kind[] = [
  { query: "amenity=cafe", title: "Cafe floor", tags: ["food"] },
  { query: "amenity=restaurant", title: "Restaurant floor", tags: ["food"] },
  { query: "amenity=bar", title: "Floor help", tags: ["food"] },
  { query: "amenity=fast_food", title: "Counter help", tags: ["food"] },
  { query: "q=supermarket", title: "Supermarket floor", tags: ["shops"] },
  { query: "q=bakery", title: "Bakery floor", tags: ["food", "shops"] },
];

const UA =
  "FirstOffer/0.1 (https://github.com/liamadam1122/firstoffer; local first-job cards from OpenStreetMap)";

function viewboxFor(origin: Pin, radiusKm: number): string {
  const r = Math.min(Math.max(radiusKm, 5), 100);
  const latDelta = r / 111;
  const cos = Math.max(0.2, Math.cos((origin.lat * Math.PI) / 180));
  const lngDelta = r / (111 * cos);
  const west = origin.lng - lngDelta;
  const east = origin.lng + lngDelta;
  const north = origin.lat + latDelta;
  const south = origin.lat - latDelta;
  return `${west},${north},${east},${south}`;
}

function shortPlace(display: string): string {
  return display
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(", ");
}

function osmUrl(hit: NominatimHit): string {
  const type = (hit.osm_type || "node").toLowerCase();
  const id = hit.osm_id;
  if (id == null) return "https://www.openstreetmap.org/";
  return `https://www.openstreetmap.org/${type}/${id}`;
}

async function searchKind(
  kind: Kind,
  viewbox: string,
): Promise<{ hit: NominatimHit; kind: Kind }[]> {
  const url =
    `https://nominatim.openstreetmap.org/search?format=json&limit=12&bounded=1` +
    `&viewbox=${encodeURIComponent(viewbox)}&${kind.query}`;
  try {
    const res = await fetchRetry(
      url,
      {
        headers: { "User-Agent": UA, Accept: "application/json" },
        next: { revalidate: 60 * 60 * 6 },
      },
      14000,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as NominatimHit[] | { error?: unknown };
    if (!Array.isArray(data)) return [];
    return data.map((hit) => ({ hit, kind }));
  } catch {
    return [];
  }
}

/**
 * Nearby cafes, restaurants, bars, and shops from OpenStreetMap (Nominatim).
 * Worldwide. These are places that might hire — not public help-wanted ads.
 */
export async function loadLocalPlaces(
  origin: Pin,
  maxKm: number,
  unit: DistanceUnit = "km",
): Promise<Job[]> {
  const radius = Math.min(Math.max(maxKm, 5), 100);
  const viewbox = viewboxFor(origin, radius);

  // Two waves so we stay polite to Nominatim while still finishing under the jobs timeout.
  const wave1 = await Promise.all(KINDS.slice(0, 3).map((kind) => searchKind(kind, viewbox)));
  await new Promise((r) => setTimeout(r, 900));
  const wave2 = await Promise.all(KINDS.slice(3).map((kind) => searchKind(kind, viewbox)));
  const collected = [...wave1.flat(), ...wave2.flat()];

  const seen = new Set<string>();
  const jobs: Job[] = [];

  const ROAD =
    /^(carrer|carretera|calle|rua|rue|road|street|st\.|avenue|av\.|via|weg|strada|gasse|lane|drive|plaza|plaça|square)\b/i;

  for (const { hit, kind } of collected) {
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const distanceKm = haversineKm(origin.lat, origin.lng, lat, lng);
    if (distanceKm > radius + 0.5) continue;

    const company = (hit.name || "").trim();
    // Skip unnamed hits and roads Nominatim sometimes returns as "places".
    if (!company || ROAD.test(company)) continue;
    if (hit.class === "highway" || hit.type === "residential") continue;
    const key = `${hit.osm_type || "n"}:${hit.osm_id || hit.place_id || company}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const location = shortPlace(hit.display_name || company);
    const url = osmUrl(hit);
    const id = `osm-${hit.osm_type || "n"}-${hit.osm_id || hit.place_id || jobs.length}`;

    jobs.push({
      id,
      company,
      title: kind.title,
      location,
      remote: false,
      type: "help",
      kind: "help-wanted",
      tags: kind.tags,
      matchWhy: LOCAL_PLACE_DISCLAIMER,
      deadline: "ask them",
      snippet: LOCAL_PLACE_DISCLAIMER,
      requirements: [
        "No public help-wanted poster found",
        "Ask the place directly if they’re hiring",
      ],
      applyUrl: url,
      sourceUrl: url,
      sourceName: "OpenStreetMap",
      accent: companyAccent(company),
      lat,
      lng,
      distanceKm: Math.round(distanceKm * 10) / 10,
      travelLabel: formatDistance(distanceKm, unit),
      localPlace: true,
    });
  }

  return jobs
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
    .slice(0, 24);
}
