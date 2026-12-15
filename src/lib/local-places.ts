import { canReach, contactFromTags } from "@/lib/contact";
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
    `https://nominatim.openstreetmap.org/search?format=json&limit=40&bounded=1` +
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
  max = MAX_PLACES,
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
    .slice(0, max);
}

/** Most places we return. Enough for a full deck, small enough to stay fast. */
export const MAX_PLACES = 30;
/** Subscribers: more places, every kind, ranked on the device. */
export const MAX_PLACES_PAID = 160;
/**
 * Overpass caps how many results it returns and doesn't sort them by distance,
 * so in a dense city a big radius could drop the closest places. A second,
 * small ring around them always comes back complete.
 */
const INNER_RING_KM = 2;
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

/** OSM tag value -> what the card calls the place, and which deck lane and interests it fits. */
const PLACE_KINDS: Record<string, { title: string; tags: string[] }> = {
  "amenity=cafe": { title: "Café", tags: ["food", "coffee"] },
  "amenity=restaurant": { title: "Restaurant", tags: ["food", "cooking", "serving"] },
  "amenity=bar": { title: "Bar", tags: ["food", "serving"] },
  "amenity=pub": { title: "Pub", tags: ["food", "serving"] },
  "amenity=fast_food": { title: "Fast food", tags: ["food", "cooking"] },
  "amenity=ice_cream": { title: "Ice cream shop", tags: ["food", "shops", "baking"] },
  "amenity=biergarten": { title: "Beer garden", tags: ["food", "serving"] },
  "shop=supermarket": { title: "Supermarket", tags: ["shops", "groceries"] },
  "shop=convenience": { title: "Corner shop", tags: ["shops", "groceries"] },
  "shop=bakery": { title: "Bakery", tags: ["food", "shops", "baking"] },
  "shop=pastry": { title: "Pastry shop", tags: ["food", "shops", "baking"] },
  "shop=greengrocer": { title: "Greengrocer", tags: ["shops", "groceries", "plants"] },
  "shop=butcher": { title: "Butcher", tags: ["shops", "groceries"] },
  "shop=deli": { title: "Deli", tags: ["food", "shops", "cooking"] },
  "shop=clothes": { title: "Clothing shop", tags: ["shops", "fashion"] },
  "shop=shoes": { title: "Shoe shop", tags: ["shops", "fashion"] },
  "shop=books": { title: "Bookshop", tags: ["shops", "books"] },
  "shop=gift": { title: "Gift shop", tags: ["shops"] },
  "shop=florist": { title: "Florist", tags: ["shops", "plants"] },
  "shop=sports": { title: "Sports shop", tags: ["shops", "sports"] },
  "shop=toys": { title: "Toy shop", tags: ["shops", "kids"] },
  "shop=department_store": { title: "Department store", tags: ["shops", "groceries", "fashion"] },
  "tourism=hotel": { title: "Hotel", tags: ["people", "travel"] },
  "tourism=hostel": { title: "Hostel", tags: ["people", "travel"] },
};

/**
 * More kinds of place, asked for only when a subscriber's interests call for them,
 * so a reader sees bookshops and a gamer sees game shops, not only cafés.
 * Keyed by interest id (see src/lib/taste.ts).
 */
const EXTRA_KINDS: Record<string, Record<string, { title: string; tags: string[] }>> = {
  books: {
    "shop=stationery": { title: "Stationery shop", tags: ["shops", "books", "art"] },
  },
  sports: {
    "leisure=fitness_centre": { title: "Gym", tags: ["people", "sports"] },
    "leisure=sports_centre": { title: "Sports centre", tags: ["people", "sports"] },
    "shop=outdoor": { title: "Outdoor shop", tags: ["shops", "sports", "plants"] },
  },
  kids: {
    "shop=baby_goods": { title: "Baby shop", tags: ["shops", "kids"] },
  },
  animals: {
    "shop=pet": { title: "Pet shop", tags: ["shops", "animals"] },
    "shop=pet_grooming": { title: "Pet groomer", tags: ["animals"] },
  },
  music: {
    "shop=musical_instrument": { title: "Music shop", tags: ["shops", "music"] },
    "shop=music": { title: "Record shop", tags: ["shops", "music"] },
  },
  tech: {
    "shop=electronics": { title: "Electronics shop", tags: ["shops", "tech"] },
    "shop=mobile_phone": { title: "Phone shop", tags: ["shops", "tech"] },
    "shop=computer": { title: "Computer shop", tags: ["shops", "tech"] },
    "shop=video_games": { title: "Game shop", tags: ["shops", "tech"] },
    "shop=games": { title: "Game shop", tags: ["shops", "tech", "film"] },
  },
  art: {
    "shop=art": { title: "Art shop", tags: ["shops", "art"] },
    "shop=craft": { title: "Craft shop", tags: ["shops", "art"] },
    "shop=frame": { title: "Framing shop", tags: ["shops", "art"] },
    "shop=photo": { title: "Photo shop", tags: ["shops", "art"] },
  },
  plants: {
    "shop=garden_centre": { title: "Garden centre", tags: ["shops", "plants", "outdoors"] },
  },
  beauty: {
    "shop=hairdresser": { title: "Hair salon", tags: ["people", "beauty"] },
    "shop=beauty": { title: "Beauty salon", tags: ["people", "beauty"] },
    "shop=cosmetics": { title: "Cosmetics shop", tags: ["shops", "beauty"] },
    "shop=perfumery": { title: "Perfume shop", tags: ["shops", "beauty"] },
  },
  travel: {
    "tourism=guest_house": { title: "Guest house", tags: ["people", "travel"] },
  },
  fashion: {
    "shop=second_hand": { title: "Second-hand shop", tags: ["shops", "fashion"] },
    "shop=bag": { title: "Bag shop", tags: ["shops", "fashion"] },
  },
  bikes: {
    "shop=bicycle": { title: "Bike shop", tags: ["shops", "bikes"] },
  },
  film: {
    "amenity=cinema": { title: "Cinema", tags: ["people", "film"] },
    "amenity=theatre": { title: "Theatre", tags: ["people", "film"] },
    "leisure=bowling_alley": { title: "Bowling alley", tags: ["people", "film", "sports"] },
    "leisure=amusement_arcade": { title: "Arcade", tags: ["people", "film", "tech"] },
  },
};

const ALL_KINDS: Record<string, { title: string; tags: string[] }> = Object.assign(
  {},
  PLACE_KINDS,
  ...Object.values(EXTRA_KINDS),
);

function overpassLines(origin: Pin, radiusM: number, keys: string[]): string {
  const around = `(around:${Math.round(radiusM)},${origin.lat.toFixed(5)},${origin.lng.toFixed(5)})`;
  const groups: Record<string, string[]> = {};
  for (const key of keys) {
    const [tag, value] = key.split("=");
    (groups[tag] ||= []).push(value);
  }
  return Object.entries(groups)
    .map(([tag, values]) => `nwr["${tag}"~"^(${values.join("|")})$"]["name"]${around};`)
    .join("");
}

/** One request: the near ring in full, then the whole radius. */
function overpassQuery(origin: Pin, radiusM: number, keys: string[]): string {
  const innerM = INNER_RING_KM * 1000;
  if (radiusM <= innerM * 1.5) {
    return `[out:json][timeout:12];(${overpassLines(origin, radiusM, keys)});out center tags 900;`;
  }
  return (
    `[out:json][timeout:12];` +
    `(${overpassLines(origin, innerM, keys)})->.near;.near out center tags 400;` +
    `(${overpassLines(origin, radiusM, keys)})->.far;.far out center tags 900;`
  );
}

function kindOf(tags: Record<string, string>): { title: string; tags: string[] } | null {
  for (const key of ["amenity", "shop", "tourism", "leisure"]) {
    const value = tags[key];
    if (value && ALL_KINDS[`${key}=${value}`]) return ALL_KINDS[`${key}=${value}`];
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
  keys: string[] = Object.keys(PLACE_KINDS),
  countryCode?: string,
): Promise<Job[] | null> {
  if (!keys.length) return [];
  const radiusKm = Math.min(Math.max(maxKm, 1), OVERPASS_MAX_KM);
  // OVERPASS_URL lets you point at another Overpass instance (or a mirror) if the main one is busy.
  // Public instances that allow app use (OSM wiki, 2026-12): private.coffee and
  // VK Maps. The main FOSSGIS server discourages app traffic, so it's left out
  // unless OVERPASS_URL points at it.
  const endpoints = process.env.OVERPASS_URL
    ? [process.env.OVERPASS_URL]
    : [
        "https://overpass.private.coffee/api/interpreter",
        "https://maps.vk.com/osm/tools/overpass/api/interpreter",
      ];
  const query = encodeURIComponent(overpassQuery(origin, radiusKm * 1000, keys));
  // Ask every instance at once and take the first good answer (busy ones are
  // slow, not wrong), so a busy server never adds its timeout to the wait.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 11000);
  let elements: OverpassElement[] | null = null;
  try {
    elements = await Promise.any(
      endpoints.map(async (endpoint) => {
        const res = await fetch(`${endpoint}?data=${query}`, {
          headers: { "User-Agent": UA, Accept: "application/json" },
          signal: ctrl.signal,
          next: { revalidate: 60 * 60 * 12 },
        });
        if (!res.ok) throw new Error(`overpass ${res.status}`);
        const data = (await res.json()) as { elements?: OverpassElement[] };
        if (!Array.isArray(data.elements)) throw new Error("overpass: no elements");
        return data.elements;
      }),
    );
  } catch {
    elements = null;
  } finally {
    clearTimeout(timer);
    ctrl.abort();
  }
  if (!elements) return null;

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
    const contact = contactFromTags(tags, countryCode);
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
      ...(contact ? { contact } : {}),
    });
  }

  // Every place in range, nearest first. `pickPlaces` decides which make the deck.
  // (The near ring and the full radius overlap; `seen` above drops the repeats.)
  return jobs.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}

/** OSM keys worth a second query for these interests. Empty for no interests. */
export function extraKindKeys(prefer: string[]): string[] {
  const keys = new Set<string>();
  for (const id of prefer) {
    for (const key of Object.keys(EXTRA_KINDS[id] ?? {})) keys.add(key);
  }
  return [...keys];
}

/**
 * Which nearby places make the deck. Without interests: the nearest ones.
 * With interests: the nearest few of each kind they like are kept first (so a
 * book lover in a street full of cafés still sees the bookshop), then the rest
 * fills up by distance. Liked kinds come first in the list; callers that trim
 * the list keep them.
 */
export function pickPlaces(
  all: Job[],
  prefer: string[],
  max = MAX_PLACES,
  variety = max > MAX_PLACES,
): Job[] {
  const byDistance = (a: Job, b: Job) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
  const sorted = [...all].sort(byDistance);
  if (!prefer.length && !variety) return sorted.slice(0, max);
  const picked: Job[] = [];
  const taken = new Set<string>();
  const take = (job: Job) => {
    picked.push(job);
    taken.add(job.id);
  };
  // Up to 2/3 of the deck goes to liked kinds, shared fairly between them.
  if (prefer.length) {
    const perKind = Math.max(3, Math.floor((max * 2) / 3 / prefer.length));
    for (const id of prefer) {
      let count = 0;
      for (const job of sorted) {
        if (count >= perKind || picked.length >= max) break;
        if (taken.has(job.id) || !job.tags.includes(id)) continue;
        take(job);
        count++;
      }
    }
  }
  // Variety: the nearest two of every other kind of place, so the deck isn't
  // thirty cafés because the street is full of them. Up to a third of the deck.
  if (variety) {
    const cap = picked.length + Math.floor(max / 3);
    const perTitle = new Map<string, number>();
    for (const job of sorted) {
      if (picked.length >= Math.min(cap, max)) break;
      if (taken.has(job.id)) continue;
      const n = perTitle.get(job.title) ?? 0;
      if (n >= 2) continue;
      perTitle.set(job.title, n + 1);
      take(job);
    }
  }
  const chosen = [...picked].sort(byDistance);
  const rest = sorted.filter((job) => !taken.has(job.id)).slice(0, Math.max(0, max - chosen.length));
  return [...chosen, ...rest];
}

/**
 * Nearby cafés, restaurants, bars, shops and hotels that might hire, plus the
 * kinds of place a subscriber said they like (`prefer`, interest ids).
 * Overpass first (complete, one request per set); Nominatim if Overpass is down.
 */
export async function loadLocalPlaces(
  origin: Pin,
  maxKm: number,
  unit: DistanceUnit = "km",
  prefer: string[] = [],
  /** Subscribers: every kind of place, more of them. Ranking happens on the device. */
  everyKind = false,
  /** ISO country, so local phone numbers can be written with their country code. */
  countryCode?: string,
): Promise<Job[]> {
  const max = everyKind ? MAX_PLACES_PAID : MAX_PLACES;
  const keys = everyKind
    ? Object.keys(ALL_KINDS)
    : [...Object.keys(PLACE_KINDS), ...extraKindKeys(prefer)];
  const found = await loadFromOverpass(origin, maxKm, unit, keys, countryCode);
  if (found && found.length) {
    // Places that list an email or phone can be messaged straight from the app,
    // so they get the seats first; the rest fill up what's left.
    const reachable = pickPlaces(found.filter(canReach), prefer, max);
    if (reachable.length >= max) return reachable;
    const taken = new Set(reachable.map((job) => job.id));
    const rest = pickPlaces(
      found.filter((job) => !taken.has(job.id)),
      prefer,
      max - reachable.length,
    );
    return [...reachable, ...rest];
  }
  return pickPlaces(await loadFromNominatim(origin, maxKm, unit, max), prefer, max);
}
