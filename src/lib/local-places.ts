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

/** Fallback when Overpass is down: Nominatim, a handful of hits per kind. */
async function loadFromNominatim(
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
    .slice(0, MAX_PLACES);
}

/** Most places we return. Enough for a full deck, small enough to stay fast. */
export const MAX_PLACES = 30;
/** Overpass gets slow and noisy past this; dense towns have plenty inside it. */
const OVERPASS_MAX_KM = 25;

type OverpassElement = {
  type?: string;
  id?: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
};

/** OSM tag value -> what the card calls the place, and which deck lane it fits. */
const PLACE_KINDS: Record<string, { title: string; tags: string[] }> = {
  "amenity=cafe": { title: "Café", tags: ["food"] },
  "amenity=restaurant": { title: "Restaurant", tags: ["food"] },
  "amenity=bar": { title: "Bar", tags: ["food"] },
  "amenity=pub": { title: "Pub", tags: ["food"] },
  "amenity=fast_food": { title: "Fast food", tags: ["food"] },
  "amenity=ice_cream": { title: "Ice cream shop", tags: ["food", "shops"] },
  "amenity=biergarten": { title: "Beer garden", tags: ["food"] },
  "shop=supermarket": { title: "Supermarket", tags: ["shops"] },
  "shop=convenience": { title: "Corner shop", tags: ["shops"] },
  "shop=bakery": { title: "Bakery", tags: ["food", "shops"] },
  "shop=pastry": { title: "Pastry shop", tags: ["food", "shops"] },
  "shop=greengrocer": { title: "Greengrocer", tags: ["shops"] },
  "shop=butcher": { title: "Butcher", tags: ["shops"] },
  "shop=deli": { title: "Deli", tags: ["food", "shops"] },
  "shop=clothes": { title: "Clothing shop", tags: ["shops"] },
  "shop=shoes": { title: "Shoe shop", tags: ["shops"] },
  "shop=books": { title: "Bookshop", tags: ["shops"] },
  "shop=gift": { title: "Gift shop", tags: ["shops"] },
  "shop=florist": { title: "Florist", tags: ["shops"] },
  "shop=sports": { title: "Sports shop", tags: ["shops"] },
  "shop=toys": { title: "Toy shop", tags: ["shops"] },
  "shop=department_store": { title: "Department store", tags: ["shops"] },
  "tourism=hotel": { title: "Hotel", tags: ["people"] },
  "tourism=hostel": { title: "Hostel", tags: ["people"] },
};

function overpassQuery(origin: Pin, radiusM: number): string {
  const around = `(around:${Math.round(radiusM)},${origin.lat.toFixed(5)},${origin.lng.toFixed(5)})`;
  const groups: Record<string, string[]> = {};
  for (const key of Object.keys(PLACE_KINDS)) {
    const [tag, value] = key.split("=");
    (groups[tag] ||= []).push(value);
  }
  const lines = Object.entries(groups).map(
    ([tag, values]) => `nwr["${tag}"~"^(${values.join("|")})$"]["name"]${around};`,
  );
  return `[out:json][timeout:12];(${lines.join("")});out center tags 600;`;
}

function kindOf(tags: Record<string, string>): { title: string; tags: string[] } | null {
  for (const key of ["amenity", "shop", "tourism"]) {
    const value = tags[key];
    if (value && PLACE_KINDS[`${key}=${value}`]) return PLACE_KINDS[`${key}=${value}`];
  }
  return null;
}

function addressOf(tags: Record<string, string>): string {
  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
  const town = tags["addr:city"] || tags["addr:town"] || tags["addr:village"] || "";
  return [street, town].filter(Boolean).join(", ");
}

function webOf(tags: Record<string, string>): string {
  const raw = (tags.website || tags["contact:website"] || "").trim();
  if (!/^https?:\/\//i.test(raw)) return "";
  try {
    return new URL(raw).toString();
  } catch {
    return "";
  }
}

/**
 * Every named café, restaurant, bar and shop around them, from OpenStreetMap via
 * Overpass. One query, worldwide, nearest first. Places that might hire, never
 * presented as job ads.
 */
async function loadFromOverpass(
  origin: Pin,
  maxKm: number,
  unit: DistanceUnit,
): Promise<Job[] | null> {
  const radiusKm = Math.min(Math.max(maxKm, 1), OVERPASS_MAX_KM);
  // OVERPASS_URL lets you point at another Overpass instance (or a mirror) if the main one is busy.
  const endpoint = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";
  const url = `${endpoint}?data=${encodeURIComponent(
    overpassQuery(origin, radiusKm * 1000),
  )}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 13000);
  let elements: OverpassElement[];
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: ctrl.signal,
      next: { revalidate: 60 * 60 * 12 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { elements?: OverpassElement[] };
    if (!Array.isArray(data.elements)) return null;
    elements = data.elements;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }

  const seen = new Set<string>();
  const jobs: Job[] = [];
  for (const el of elements) {
    const tags = el.tags || {};
    const company = (tags.name || "").trim();
    const kind = kindOf(tags);
    if (!company || !kind) continue;
    const lat = Number(el.lat ?? el.center?.lat);
    const lng = Number(el.lon ?? el.center?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const distanceKm = haversineKm(origin.lat, origin.lng, lat, lng);
    if (distanceKm > radiusKm + 0.2) continue;
    // Chains and mapped duplicates: one card per name per ~100 m.
    const key = `${company.toLowerCase()}@${lat.toFixed(3)},${lng.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const map = `https://www.openstreetmap.org/${el.type || "node"}/${el.id}`;
    const site = webOf(tags);
    jobs.push({
      id: `osm-${el.type || "node"}-${el.id}`,
      company,
      title: kind.title,
      location: addressOf(tags) || kind.title,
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
      applyUrl: site || map,
      sourceUrl: map,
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
    .slice(0, MAX_PLACES);
}

/**
 * Nearby cafés, restaurants, bars, shops and hotels that might hire.
 * Overpass first (complete, one request); Nominatim if Overpass is down.
 */
export async function loadLocalPlaces(
  origin: Pin,
  maxKm: number,
  unit: DistanceUnit = "km",
): Promise<Job[]> {
  const fromOverpass = await loadFromOverpass(origin, maxKm, unit);
  if (fromOverpass && fromOverpass.length) return fromOverpass;
  return loadFromNominatim(origin, maxKm, unit);
}
