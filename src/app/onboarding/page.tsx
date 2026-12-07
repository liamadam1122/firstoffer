"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { knownCity } from "@/lib/places";
import { setProfile, useAppState, useHasHydrated } from "@/lib/store";
import {
  HOUR_OPTIONS,
  LANE_OPTIONS,
  MINUTE_OPTIONS,
  type HoursWanted,
  type Interest,
  type Lane,
} from "@/lib/types";

const LANE_TO_INTEREST: Record<Lane, Interest> = {
  food: "ops",
  bikes: "ops",
  shops: "ops",
  design: "design",
  code: "engineering",
  numbers: "business",
  people: "ops",
  outdoors: "ops",
};

function toggle(list: Lane[], id: Lane): Lane[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export default function OnboardingPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [likes, setLikes] = useState<Lane[]>([]);
  const [willDo, setWillDo] = useState<Lane[]>([]);
  const [hoursWanted, setHoursWanted] = useState<HoursWanted>("few");
  const [maxMinutes, setMaxMinutes] = useState<(typeof MINUTE_OPTIONS)[number]>(15);
  const [city, setCity] = useState("");
  const [geo, setGeo] = useState<{ lat: number; lng: number; label?: string } | null>(
    null,
  );
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (!hydrated || seeded) return;
    setSeeded(true);
    const profile = state.profile;
    if (!profile) return;
    if (profile.likes?.length) setLikes(profile.likes);
    if (profile.willDo?.length) setWillDo(profile.willDo);
    if (profile.hoursWanted) setHoursWanted(profile.hoursWanted);
    if (profile.maxMinutes) setMaxMinutes(profile.maxMinutes);
    if (profile.locationPref && profile.locationPref !== "near you") {
      setCity(profile.locationPref);
    }
    if (profile.geo) setGeo(profile.geo);
  }, [hydrated, seeded, state.profile]);

  const canSubmit = (city.trim().length > 1 || Boolean(geo)) && likes.length > 0 && willDo.length > 0;

  function shareLocation() {
    setStatus("asking…");
    if (!navigator.geolocation) {
      setStatus("this browser won’t share location. type a city.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGeo({ lat, lng });
        try {
          const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
          if (res.ok) {
            const data = (await res.json()) as { label?: string };
            if (data.label) {
              setCity(data.label);
              setGeo({ lat, lng, label: data.label });
              setStatus(data.label);
              return;
            }
          }
        } catch {
          // coords are enough
        }
        setStatus("got your location");
      },
      () => {
        setStatus("blocked or timed out. type a city.");
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  async function finish() {
    if (!canSubmit || busy) return;
    setBusy(true);
    setStatus(null);
    let lat = geo?.lat;
    let lng = geo?.lng;
    let label = city.trim();
    const known = knownCity(label);
    if (known) {
      label = known.label;
      if (lat == null || lng == null) {
        lat = known.lat;
        lng = known.lng;
      }
    } else if ((lat == null || lng == null) && label) {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(label)}`);
        const data = (await res.json()) as {
          lat?: number;
          lng?: number;
          label?: string;
          error?: string;
        };
        if (!res.ok || typeof data.lat !== "number" || typeof data.lng !== "number") {
          setStatus(data.error || "couldn’t find that city.");
          setBusy(false);
          return;
        }
        lat = data.lat;
        lng = data.lng;
        label = data.label || label;
      } catch {
        setStatus("couldn’t look up that city.");
        setBusy(false);
        return;
      }
    }

    const interests = [
      ...new Set(willDo.map((lane) => LANE_TO_INTEREST[lane])),
    ];
    setProfile({
      name: state.profile?.name || "",
      locationPref: label || geo?.label || "near you",
      workStyle: "any",
      interests,
      likes,
      willDo,
      hoursWanted,
      maxMinutes,
      resumeText: state.profile?.resumeText || "",
      createdAt: state.profile?.createdAt || new Date().toISOString(),
      geo:
        lat != null && lng != null
          ? {
              lat,
              lng,
              label: label || geo?.label,
              updatedAt: new Date().toISOString(),
            }
          : undefined,
    });
    router.push("/stack");
  }

  if (!hydrated) {
    return (
      <AppShell showNav={false}>
        <p className="py-24 text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  return (
    <AppShell showNav={false}>
      <form
        className="mx-auto flex w-full max-w-lg flex-1 flex-col py-4"
        onSubmit={(event) => {
          event.preventDefault();
          void finish();
        }}
      >
        <p className="eyebrow">before the deck</p>
        <h1 className="page-title mt-2">what you’ll do</h1>

        <fieldset className="mt-8">
          <legend className="text-base font-semibold text-[var(--ink)]">
            what do you like doing
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {LANE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="chip"
                data-active={likes.includes(opt.id)}
                onClick={() => setLikes((prev) => toggle(prev, opt.id))}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-8">
          <legend className="text-base font-semibold text-[var(--ink)]">
            what will you actually do
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {LANE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="chip"
                data-active={willDo.includes(opt.id)}
                onClick={() => setWillDo((prev) => toggle(prev, opt.id))}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-8">
          <legend className="text-base font-semibold text-[var(--ink)]">
            how much
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {HOUR_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="chip"
                data-active={hoursWanted === opt.id}
                onClick={() => setHoursWanted(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-8">
          <legend className="text-base font-semibold text-[var(--ink)]">
            how far
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {MINUTE_OPTIONS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                className="chip"
                data-active={maxMinutes === minutes}
                onClick={() => setMaxMinutes(minutes)}
              >
                {minutes} min
              </button>
            ))}
          </div>
        </fieldset>

        <label className="mt-8 block text-base font-semibold text-[var(--ink)]" htmlFor="city">
          city
        </label>
        <input
          id="city"
          className="field mt-3"
          placeholder="New York or Amsterdam"
          value={city}
          onChange={(event) => setCity(event.target.value)}
          autoComplete="address-level2"
        />
        <button type="button" className="btn-ghost mt-3 w-fit" onClick={shareLocation}>
          share where I am
        </button>
        {status && <p className="mt-3 text-sm text-[var(--muted)]">{status}</p>}

        <button type="submit" className="btn-primary mt-10 w-fit" disabled={!canSubmit || busy}>
          {busy ? "finding jobs…" : "show jobs"}
        </button>
      </form>
    </AppShell>
  );
}
