import { NEARBY_HELP_SAMPLES } from "@/data/jobs";
import { companyAccent, looksRemote, type Job } from "@/lib/job";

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

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<{ city?: string; region?: string; label: string }> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
    const res = await fetch(url, {
      headers: { "User-Agent": "FirstOffer/0.1" },
      next: { revalidate: 86400 },
    });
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

type AdzunaHit = {
  id: string;
  title: string;
  company?: { display_name?: string };
  location?: { display_name?: string; area?: string[] };
  description?: string;
  redirect_url?: string;
  latitude?: number;
  longitude?: number;
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted?: number | boolean;
};

function adzunaConfigured() {
  return Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
}

async function fetchAdzunaNearby(
  lat: number,
  lng: number,
  radiusKm: number,
  place: string,
): Promise<Job[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return [];

  const country = process.env.ADZUNA_COUNTRY || "us";
  const what = encodeURIComponent("volunteer OR \"help wanted\" OR internship OR \"community\" ");
  const where = encodeURIComponent(place);
  // Adzuna distance is in km for most countries
  const url =
    `https://api.adzuna.com/v1/api/jobs/${country}/search/1` +
    `?app_id=${encodeURIComponent(appId)}` +
    `&app_key=${encodeURIComponent(appKey)}` +
    `&results_per_page=20` +
    `&what=${what}` +
    `&where=${where}` +
    `&distance=${Math.round(radiusKm)}` +
    `&content-type=application/json`;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "FirstOffer/0.1" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: AdzunaHit[] };
    return (data.results || []).map((hit) => {
      const company = hit.company?.display_name || "Local posting";
      const location = hit.location?.display_name || place;
      const predicted = Boolean(hit.salary_is_predicted);
      const hasStated =
        !predicted &&
        typeof hit.salary_min === "number" &&
        hit.salary_min > 0 &&
        typeof hit.salary_max === "number" &&
        hit.salary_max > 0;
      const payBand = hasStated
        ? `$${Math.round(hit.salary_min!)}–$${Math.round(hit.salary_max!)}`
        : undefined;
      const jobLat = hit.latitude;
      const jobLng = hit.longitude;
      const distanceKm =
        typeof jobLat === "number" && typeof jobLng === "number"
          ? Math.round(haversineKm(lat, lng, jobLat, jobLng) * 10) / 10
          : undefined;
      return {
        id: `adzuna-${hit.id}`,
        company,
        title: hit.title,
        location,
        remote: looksRemote(location),
        payBand,
        type: /intern/i.test(hit.title) ? "internship" : "help",
        kind: /volunteer/i.test(hit.title) ? "volunteer" : "help-wanted",
        tags: ["local", "ops"],
        matchWhy: distanceKm != null
          ? `~${distanceKm} km away via Adzuna open listings.`
          : "nearby via Adzuna open listings.",
        deadline: "see posting",
        snippet: (hit.description || "").replace(/<[^>]+>/g, " ").slice(0, 280),
        requirements: ["See the source posting"],
        applyUrl: hit.redirect_url || "https://www.adzuna.com/",
        sourceUrl: hit.redirect_url || "https://www.adzuna.com/",
        sourceName: "Adzuna",
        accent: companyAccent(company),
        lat: jobLat,
        lng: jobLng,
        distanceKm,
        verifiedAt: new Date().toISOString().slice(0, 10),
      } satisfies Job;
    });
  } catch {
    return [];
  }
}

export type NearbyPayload = {
  jobs: Job[];
  place: string;
  radiusKm: number;
  mode: "adzuna" | "demo-sample";
  note: string;
  adzunaConfigured: boolean;
};

export async function loadNearbyHelp(opts: {
  lat: number;
  lng: number;
  radiusKm: number;
}): Promise<NearbyPayload> {
  const { lat, lng } = opts;
  const radiusKm = Math.max(5, Math.min(opts.radiusKm, 200));
  const geo = await reverseGeocode(lat, lng);
  const configured = adzunaConfigured();

  if (configured) {
    const jobs = await fetchAdzunaNearby(lat, lng, radiusKm, geo.city || geo.label);
    if (jobs.length) {
      return {
        jobs,
        place: geo.label,
        radiusKm,
        mode: "adzuna",
        note: "Listings near you.",
        adzunaConfigured: true,
      };
    }
  }

  // Place-specific boards only. National pages are not a city, so they stay out.
  const localIds = new Set([
    "help-sfpl-volunteer",
    "help-nyc-parks-volunteer",
    "help-handson-bayarea",
    "help-vca-amsterdam",
    "help-regenboog-amsterdam",
    "help-redcross-amsterdam",
  ]);
  const samples = NEARBY_HELP_SAMPLES.filter((job) => localIds.has(job.id))
    .map((job) => {
      const distanceKm =
        job.lat != null && job.lng != null
          ? Math.round(haversineKm(lat, lng, job.lat, job.lng) * 10) / 10
          : undefined;
      return { ...job, distanceKm, demoOnly: true as const };
    })
    .filter((job) => (job.distanceKm ?? 9e9) <= radiusKm)
    .sort((a, b) => (a.distanceKm ?? 9e9) - (b.distanceKm ?? 9e9));

  return {
    jobs: samples,
    place: geo.label,
    radiusKm,
    mode: "demo-sample",
    note: samples.length
      ? configured
        ? `Live scan was empty. Saved boards within ${radiusKm} km.`
        : `Saved boards within ${radiusKm} km.`
      : configured
        ? `Nothing within ${radiusKm} km of ${geo.label}.`
        : `No saved boards within ${radiusKm} km of ${geo.label}. The ones on file are in New York, Amsterdam, and the Bay Area.`,
    adzunaConfigured: configured,
  };
}
