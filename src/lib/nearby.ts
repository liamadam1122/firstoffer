export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

import { fetchRetry } from "@/lib/net";

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<{ city?: string; region?: string; label: string }> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
    const res = await fetchRetry(
      url,
      {
        headers: { "User-Agent": "FirstOffer/0.1" },
        next: { revalidate: 86400 },
      },
      10000,
    );
    if (!res.ok) return { label: `${lat.toFixed(2)}, ${lng.toFixed(2)}` };
    const data = (await res.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
    };
    const city = data.city || data.locality;
    const region = data.principalSubdivision;
    const label = [city, region, data.countryName].filter(Boolean).join(", ");
    return { city, region, label: label || `${lat.toFixed(2)}, ${lng.toFixed(2)}` };
  } catch {
    return { label: `${lat.toFixed(2)}, ${lng.toFixed(2)}` };
  }
}
