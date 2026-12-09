/** Read lat/lng from query params. Missing keys stay undefined (Number(null) is 0). */
export function readCoord(
  params: URLSearchParams,
  key: "lat" | "lng",
): number | undefined {
  if (!params.has(key)) return undefined;
  const raw = params.get(key);
  if (raw == null || raw.trim() === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  if (key === "lat" && Math.abs(n) > 90) return undefined;
  if (key === "lng" && Math.abs(n) > 180) return undefined;
  return n;
}

export function readCoordPair(params: URLSearchParams): {
  lat?: number;
  lng?: number;
} {
  const lat = readCoord(params, "lat");
  const lng = readCoord(params, "lng");
  if (lat == null || lng == null) return {};
  return { lat, lng };
}
