import { NextResponse } from "next/server";
import { joobleConfigured } from "@/lib/sources/jooble";
import { reedConfigured } from "@/lib/sources/reed";
import { metaAdsConfigured } from "@/lib/sources/meta-ads";

/**
 * Which job feeds are switched on. Yes/no only, never a key.
 * Keyless feeds are always on; keyed ones need their env vars in Vercel.
 */
export function GET() {
  const on = (v?: string) => Boolean(v && v.trim());
  return NextResponse.json({
    always: {
      arbeitsagentur: "Germany",
      platsbanken: "Sweden",
      craigslist: "US, Canada",
      openstreetmap: "everywhere (places that may hire)",
    },
    keyed: {
      adzuna: on(process.env.ADZUNA_APP_ID) && on(process.env.ADZUNA_APP_KEY),
      careerjet: on(process.env.CAREERJET_API_KEY),
      jooble: joobleConfigured(),
      reed: reedConfigured(),
      metaAdLibrary: metaAdsConfigured(),
    },
  });
}
