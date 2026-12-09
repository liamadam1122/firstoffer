"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { syncServerClock, serverNowISO } from "@/lib/clock";
import {
  clearOnboardingDraft,
  readOnboardingDraft,
  writeOnboardingDraft,
} from "@/lib/draft";
import { readDistance, type DistanceUnit } from "@/lib/distance";
import {
  BLOCKED_LANGUAGE_NOTE,
  hasBlockedLanguage,
  practiceLine,
  withoutBlockedLanguage,
} from "@/lib/language";
import { fetchRetry } from "@/lib/net";
import { knownCity } from "@/lib/places";
import { setProfile, useAppState, useHasHydrated } from "@/lib/store";

const STEPS = [
  { title: "what’s your name?" },
  { title: "a photo for the note?" },
  { title: "what do you like doing?" },
  { title: "what have you done so far?" },
  { title: "how far can you travel for a job?" },
  { title: "where are you?" },
] as const;

const LAST = STEPS.length - 1;

export default function OnboardingPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState("");
  const [hobbies, setHobbies] = useState("");
  const [done, setDone] = useState("");
  const [howFar, setHowFar] = useState("");
  const [unit, setUnit] = useState<DistanceUnit | "">("");
  const [city, setCity] = useState("");
  const [geo, setGeo] = useState<{ lat: number; lng: number; label?: string } | null>(
    null,
  );
  const [note, setNote] = useState<string | null>(null);
  const [alert, setAlert] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const [fieldKey, setFieldKey] = useState(0);
  const lock = useRef(false);
  const locating = useRef(false);
  const holdUntil = useRef(0);
  const heldValue = useRef("");
  const stepGate = useRef(false);
  const saveGen = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!hydrated || seeded) return;
    const draft = readOnboardingDraft();
    if (draft) {
      setStep(draft.step);
      setName(draft.name);
      setPhoto(draft.photo.startsWith("data:image/") ? draft.photo : "");
      setHobbies(draft.hobbies);
      setDone(draft.done);
      setHowFar(draft.howFar);
      setUnit(draft.unit);
      setCity(draft.city);
      setGeo(draft.geo);
    } else if (state.profile) {
      const profile = state.profile;
      setName(profile.name || "");
      setPhoto(profile.photo || "");
      setHobbies(profile.hobbies || "");
      setDone(profile.resumeText || "");
      setHowFar(profile.maxDistance ? String(profile.maxDistance) : "");
      setUnit(profile.distanceUnit || "");
      if (profile.locationPref && profile.locationPref !== "near you") {
        setCity(profile.locationPref);
      }
      if (profile.geo) setGeo(profile.geo);
    }
    setSeeded(true);
  }, [hydrated, seeded, state.profile]);

  useEffect(() => {
    if (!seeded) return;
    writeOnboardingDraft({ step, name, photo, hobbies, done, howFar, unit, city, geo });
  }, [seeded, step, name, photo, hobbies, done, howFar, unit, city, geo]);

  function say(text: string | null, asAlert = false) {
    setNote(text);
    setAlert(asAlert);
  }

  function shareLocation() {
    if (lock.current || locating.current) return;
    locating.current = true;
    say("checking where you are…");
    setBlocked(false);
    if (!navigator.geolocation) {
      locating.current = false;
      say("This browser won’t share where you are. Type the city.", true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        locating.current = false;
        if (lock.current) return;
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setGeo({ lat, lng });
        try {
          const res = await fetchRetry(`/api/geocode?lat=${lat}&lng=${lng}`);
          if (res.ok) {
            const data = (await res.json()) as { label?: string };
            if (data.label && !hasBlockedLanguage(data.label)) {
              setCity(data.label);
              setGeo({ lat, lng, label: data.label });
              say(data.label);
              return;
            }
          }
        } catch {
          // coords are enough
        }
        say("got it.");
      },
      () => {
        locating.current = false;
        say("Location is blocked. Type the city.", true);
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  useEffect(() => {
    stepGate.current = false;
  }, [step]);

  function take(value: string, apply: (next: string) => void) {
    if (hasBlockedLanguage(value)) {
      const cleaned = withoutBlockedLanguage(value);
      heldValue.current = cleaned;
      holdUntil.current = Date.now() + 450;
      apply(cleaned);
      setBlocked(true);
      setFieldKey((n) => n + 1);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }
    // If the whole answer was the blocked word, the last letters of that word can
    // land after it is removed. Drop that short tail. A later sentence is kept.
    if (
      Date.now() < holdUntil.current &&
      heldValue.current.trim() === "" &&
      /^[a-z]{1,8}$/i.test(value)
    ) {
      apply("");
      setBlocked(true);
      setFieldKey((n) => n + 1);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }
    setBlocked(false);
    say(null);
    apply(value);
  }

  async function pickPhoto(file: File) {
    if (hasBlockedLanguage(file.name)) {
      setBlocked(true);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }
    if (!file.type.startsWith("image/")) {
      say("that file isn’t a photo.", true);
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const max = 480;
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        say("that photo didn’t load. try a different one.", true);
        return;
      }
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      let url = canvas.toDataURL("image/jpeg", 0.72);
      if (url.length > 180_000) url = canvas.toDataURL("image/jpeg", 0.5);
      if (url.length > 180_000) {
        say("that photo’s too big. try a smaller one.", true);
        return;
      }
      setBlocked(false);
      say(null);
      setPhoto(url);
    } catch {
      say("that photo didn’t load. try a different one.", true);
    }
  }

  async function finish() {
    const gen = ++saveGen.current;
    const labelStart = city.trim();
    if ((!labelStart && !geo) || lock.current) return;
    if (hasBlockedLanguage([name, hobbies, done, howFar, labelStart].join("\n"))) {
      setBlocked(true);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }
    lock.current = true;
    setBusy(true);
    say(null);
    let lat = geo?.lat;
    let lng = geo?.lng;
    let label = labelStart;
    const known = knownCity(label);
    if (known) {
      label = known.label;
      if (lat == null || lng == null) {
        lat = known.lat;
        lng = known.lng;
      }
    } else if ((lat == null || lng == null) && label) {
      try {
        const res = await fetchRetry(`/api/geocode?q=${encodeURIComponent(label)}`);
        const data = (await res.json()) as {
          lat?: number;
          lng?: number;
          label?: string;
          error?: string;
        };
        if (gen !== saveGen.current) return;
        if (!res.ok || typeof data.lat !== "number" || typeof data.lng !== "number") {
          say(data.error || "I couldn’t find that city.", true);
          lock.current = false;
          setBusy(false);
          return;
        }
        lat = data.lat;
        lng = data.lng;
        label = (data.label || label).split(",")[0]?.trim() || label;
      } catch {
        if (gen !== saveGen.current) return;
        say("I couldn’t look that city up.", true);
        lock.current = false;
        setBusy(false);
        return;
      }
    }

    if (gen !== saveGen.current) return;
    label = label.split(",")[0]?.trim() || label;

    await syncServerClock();
    if (gen !== saveGen.current) return;
    const saved = setProfile({
      name: name.trim(),
      locationPref: label || geo?.label || "",
      workStyle: "any",
      interests: [],
      maxDistance: readDistance(howFar) ?? undefined,
      distanceUnit: unit === "mi" || unit === "km" ? unit : undefined,
      hobbies: hobbies.trim(),
      photo: photo || undefined,
      resumeText: done.trim(),
      createdAt: state.profile?.createdAt || serverNowISO(),
      geo:
        lat != null && lng != null
          ? {
              lat,
              lng,
              label: label || geo?.label,
              updatedAt: serverNowISO(),
            }
          : undefined,
    });
    if (gen !== saveGen.current) return;
    if (!saved) {
      say("Type a city so I know where to look.", true);
      lock.current = false;
      setBusy(false);
      return;
    }
    clearOnboardingDraft();
    router.push("/stack");
  }

  function goBack() {
    saveGen.current += 1;
    lock.current = false;
    setBusy(false);
    setBlocked(false);
    say(null);
    setStep((n) => Math.max(0, n - 1));
  }

  function goNext() {
    if (stepGate.current || busy || lock.current) return;
    const current =
      step === 0 ? name : step === 2 ? hobbies : step === 3 ? done : step === 4 ? howFar : step === 5 ? city : "";
    if (hasBlockedLanguage(current)) {
      setBlocked(true);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }
    if (step === 4 && (readDistance(howFar) == null || (unit !== "mi" && unit !== "km"))) {
      setBlocked(false);
      say("I need a number from 1 to 100, like 10, and miles or kilometers.", true);
      return;
    }
    setBlocked(false);
    say(null);
    if (step < LAST) {
      stepGate.current = true;
      setStep(step + 1);
      return;
    }
    void finish();
  }

  if (!hydrated) {
    return (
      <AppShell showNav={false}>
        <p className="py-24 text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  const fieldText =
    step === 0 ? name : step === 2 ? hobbies : step === 3 ? done : step === 4 ? howFar : step === 5 ? city : "";
  const reaction =
    blocked || (step !== 2 && step !== 3)
      ? null
      : practiceLine(step === 2 ? hobbies : done);
  const cityReady = city.trim().length > 1 || Boolean(geo);
  const onCity = step === LAST;
  const nextDisabled =
    blocked || hasBlockedLanguage(fieldText) || busy || (onCity && !cityReady);

  return (
    <AppShell showNav={false}>
      <form
        className="mx-auto flex w-full max-w-lg flex-1 flex-col py-8"
        onSubmit={(event) => {
          event.preventDefault();
          goNext();
        }}
      >
        <p className="eyebrow">
          {step + 1} of {STEPS.length}
        </p>
        <div className="progress-track mt-3" aria-hidden="true">
          <div
            className="progress-fill"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <h1 className="page-title mt-6 text-balance">{STEPS[step].title}</h1>

        {step === 0 && (
          <input
            key={fieldKey}
            className="field mt-8"
            value={name}
            autoFocus
            autoComplete="name"
            maxLength={80}
            aria-label="what’s your name?"
            onChange={(event) => take(event.target.value, setName)}
          />
        )}

        {step === 1 && (
          <div className="mt-8">
            <p className="page-lede">It goes on the note you send. You can skip it.</p>
            <div className="photo-slot mt-4">
              {photo ? (
                <img src={photo} alt="your photo" />
              ) : (
                <span className="text-sm text-[var(--muted)]">nothing here yet</span>
              )}
            </div>
            <button
              type="button"
              className="btn-ghost mt-4"
              onClick={() => fileRef.current?.click()}
            >
              {photo ? "change photo" : "add a photo"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label={photo ? "change photo" : "add a photo"}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void pickPhoto(file);
              }}
            />
          </div>
        )}

        {step === 2 && (
          <textarea
            key={fieldKey}
            className="field mt-8 min-h-32"
            value={hobbies}
            autoFocus
            maxLength={500}
            placeholder="baking, soccer"
            aria-label="what do you like doing?"
            onChange={(event) => take(event.target.value, setHobbies)}
          />
        )}

        {step === 3 && (
          <textarea
            key={fieldKey}
            className="field mt-8 min-h-40"
            value={done}
            autoFocus
            maxLength={4000}
            placeholder="a job, a class, or something you made"
            aria-label="what have you done so far?"
            onChange={(event) => take(event.target.value, setDone)}
          />
        )}

        {step === 4 && (
          <div className="mt-8">
            <input
              key={fieldKey}
              className="field"
              value={howFar}
              autoFocus
              inputMode="numeric"
              maxLength={40}
              placeholder="10"
              aria-label="how far can you travel for a job?"
              onChange={(event) => take(event.target.value, setHowFar)}
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="chip"
                data-active={unit === "mi"}
                aria-pressed={unit === "mi"}
                onClick={() => setUnit("mi")}
              >
                miles
              </button>
              <button
                type="button"
                className="chip"
                data-active={unit === "km"}
                aria-pressed={unit === "km"}
                onClick={() => setUnit("km")}
              >
                kilometers
              </button>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="mt-8">
            <input
              id="city"
              key={fieldKey}
              className="field"
              value={city}
              autoFocus
              maxLength={80}
              placeholder="the city you’re in"
              autoComplete="address-level2"
              aria-label="where are you?"
              onChange={(event) => take(event.target.value, setCity)}
            />
            <button type="button" className="btn-ghost mt-4" onClick={shareLocation}>
              use where I am
            </button>
          </div>
        )}

        {reaction && <p className="mt-4 text-base text-[var(--ink)]">{reaction}</p>}
        {note && alert && (
          <p className="notice mt-4" role="alert">
            {note}
          </p>
        )}
        {note && !alert && note !== city.trim() && (
          <p className="mt-4 text-sm text-[var(--muted)]">{note}</p>
        )}

        <div className="mt-10 flex items-center gap-5">
          {step > 0 && (
            <button
              type="button"
              className="btn-text"
              onClick={goBack}
            >
              back
            </button>
          )}
          <button
            type="submit"
            className="btn-primary min-w-36"
            disabled={nextDisabled}
          >
            {busy ? "looking for jobs…" : onCity ? "see the jobs" : "next"}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
