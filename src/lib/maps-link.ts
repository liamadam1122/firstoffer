/**
 * Links that open a business on Google Maps.
 *
 * The only documented way to land on the place itself (its card with photos,
 * hours, reviews) is a Google place ID, so /api/maps looks the ID up when a
 * GOOGLE_PLACES_API_KEY is set. Until that answers, or without a key, the card
 * links to the best search we can build: name plus street, or name searched
 * right at the place's coordinates.
 */

export type MapsTarget = {
  name: string;
  /** Street address, "Carrer Major 5, Manacor". Empty when unknown. */
  address: string;
  lat?: number;
  lng?: number;
};

const SEARCH = "https://www.google.com/maps/search/";

function hasCoords(t: MapsTarget): t is MapsTarget & { lat: number; lng: number } {
  return (
    typeof t.lat === "number" &&
    typeof t.lng === "number" &&
    Number.isFinite(t.lat) &&
    Number.isFinite(t.lng) &&
    Math.abs(t.lat) <= 90 &&
    Math.abs(t.lng) <= 180
  );
}

/** Exact place page from a Google place ID. */
export function placeIdUrl(t: MapsTarget, placeId: string): string {
  const query = t.address ? `${t.name}, ${t.address}` : t.name;
  return `${SEARCH}?api=1&query=${encodeURIComponent(query)}&query_place_id=${encodeURIComponent(placeId)}`;
}

/** Best link without a place ID. */
export function fallbackUrl(t: MapsTarget): string | null {
  const name = t.name.trim();
  if (!name) return null;
  if (t.address) {
    return `${SEARCH}?api=1&query=${encodeURIComponent(`${name}, ${t.address}`)}`;
  }
  if (hasCoords(t)) {
    // Searches the name with the map already sitting on the place, so the one
    // business there opens instead of a pin on bare coordinates.
    return `${SEARCH}${encodeURIComponent(name)}/@${t.lat.toFixed(6)},${t.lng.toFixed(6)},18z`;
  }
  return null;
}

/** Query string for /api/maps. */
export function lookupParams(t: MapsTarget): string {
  const p = new URLSearchParams({ name: t.name });
  if (t.address) p.set("addr", t.address);
  if (hasCoords(t)) {
    p.set("lat", t.lat.toFixed(5));
    p.set("lng", t.lng.toFixed(5));
  }
  return p.toString();
}

/** Server side: Google place ID for the business, or null. */
export async function findPlaceId(t: MapsTarget, key: string): Promise<string | null> {
  const body: Record<string, unknown> = {
    textQuery: t.address ? `${t.name}, ${t.address}` : t.name,
    pageSize: 1,
  };
  if (hasCoords(t)) {
    body.locationBias = {
      circle: { center: { latitude: t.lat, longitude: t.lng }, radius: 250 },
    };
  }
  const base = process.env.PLACES_API_BASE || "https://places.googleapis.com";
  const res = await fetch(`${base}/v1/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      // IDs only: billed under Google's free, unlimited "IDs Only" SKU.
      "X-Goog-FieldMask": "places.id",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { places?: { id?: string }[] };
  const id = data.places?.[0]?.id;
  return typeof id === "string" && /^[A-Za-z0-9_-]{10,300}$/.test(id) ? id : null;
}
