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
import { isEmail, tidyEmail } from "@/lib/email";
import {
  BLOCKED_LANGUAGE_NOTE,
  hasBlockedLanguage,
  practiceLine,
  withoutBlockedLanguage,
} from "@/lib/language";
import { fetchRetry } from "@/lib/net";
import { knownCity } from "@/lib/places";
import { setProfile, useAppState, useHasHydrated } from "@/lib/store";
import { profileReady } from "@/lib/types";

export default function AccountPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
  const [panel, setPanel] = useState<"you" | "search">("you");
  const lock = useRef(false);
  const locating = useRef(false);
  const holdUntil = useRef(0);
  const heldValue = useRef("");
  const saveGen = useRef(0);
  const saveAbort = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const alreadyReady = hydrated && profileReady(state.profile);

  useEffect(() => {
    return () => {
      saveGen.current += 1;
      lock.current = false;
      saveAbort.current?.abort();
      saveAbort.current = null;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || seeded) return;
    const draft = readOnboardingDraft();
    const profile = state.profile;
    if (profile) {
      setName(profile.name || "");
      setEmail(profile.email || "");
      setPhone(profile.phone || "");
      setPhoto(profile.photo || "");
      setHobbies(profile.hobbies || "");
      setDone(profile.resumeText || "");
      setHowFar(profile.maxDistance ? String(profile.maxDistance) : "");
      setUnit(profile.distanceUnit || "");
      if (profile.locationPref && profile.locationPref !== "near you") {
        setCity(profile.locationPref.split(",")[0]?.trim() || profile.locationPref);
      }
      if (profile.geo) setGeo(profile.geo);
    } else if (draft) {
      setName(draft.name);
      setEmail(draft.email || "");
      setPhone(draft.phone || "");
      setPhoto(draft.photo.startsWith("data:image/") ? draft.photo : "");
      setHobbies(draft.hobbies);
      setDone(draft.done);
      setHowFar(draft.howFar);
      setUnit(draft.unit);
      setCity(draft.city);
      setGeo(draft.geo);
    }
    setSeeded(true);
  }, [hydrated, seeded, state.profile]);

  useEffect(() => {
    if (!seeded) return;
    writeOnboardingDraft({
      step: 0,
      name,
      email,
      phone,
      photo,
      hobbies,
      done,
      howFar,
      unit,
      city,
      geo,
    });
  }, [seeded, name, email, phone, photo, hobbies, done, howFar, unit, city, geo]);

  function say(text: string | null, asAlert = false) {
    setNote(text);
    setAlert(asAlert);
  }

  function shareLocation() {
    if (lock.current || locating.current) return;
    locating.current = true;
    say("checking where you are…");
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
              const short = data.label.split(",")[0]?.trim() || data.label;
              setCity(short);
              setGeo({ lat, lng, label: short });
              say(short);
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

  function take(value: string, apply: (next: string) => void) {
    if (hasBlockedLanguage(value)) {
      const cleaned = withoutBlockedLanguage(value);
      heldValue.current = cleaned;
      holdUntil.current = Date.now() + 450;
      apply(cleaned);
      setBlocked(true);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }
    if (
      Date.now() < holdUntil.current &&
      heldValue.current.trim() === "" &&
      /^[a-z]{1,8}$/i.test(value)
    ) {
      apply("");
      setBlocked(true);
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
      say("That file isn’t a photo.", true);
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
        say("That photo didn’t load. Try a different one.", true);
        return;
      }
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      let url = canvas.toDataURL("image/jpeg", 0.72);
      if (url.length > 180_000) url = canvas.toDataURL("image/jpeg", 0.5);
      if (url.length > 180_000) {
        say("That photo’s too big. Try a smaller one.", true);
        return;
      }
      setBlocked(false);
      say(null);
      setPhoto(url);
    } catch {
      say("That photo didn’t load. Try a different one.", true);
    }
  }

  function identityReady() {
    return (
      name.trim().length > 0 &&
      isEmail(email) &&
      phone.replace(/\D/g, "").length >= 7 &&
      !hasBlockedLanguage([name, email, phone].join("\n"))
    );
  }

  async function saveAccount(event: React.FormEvent) {
    event.preventDefault();
    if (lock.current || busy) return;

    const labelStart = city.trim().split(",")[0]?.trim() || city.trim();

    if (!alreadyReady && panel === "you") {
      if (!name.trim()) {
        say("Add your full name.", true);
        return;
      }
      if (!isEmail(email)) {
        say("Add an email we can put on your notes.", true);
        return;
      }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 7) {
      say("Add a phone number they can reach.", true);
      return;
    }
    if (hasBlockedLanguage([name, email, phone].join("\n"))) {
      setBlocked(true);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }
    setBlocked(false);
    say(null);
    setPanel("search");
    return;
  }

  if (!name.trim()) {
    say("Add your full name.", true);
    return;
  }
  if (!isEmail(email)) {
    say("Add an email we can put on your notes.", true);
    return;
  }
  if (!phone.trim() || phone.replace(/\D/g, "").length < 7) {
    say("Add a phone number they can reach.", true);
    return;
  }
    if (readDistance(howFar) == null || (unit !== "mi" && unit !== "km")) {
      say("I need a number from 1 to 100, like 10, and miles or kilometers.", true);
      return;
    }
    if (!labelStart && !geo) {
      say("Type a city so I know where to look.", true);
      return;
    }
    if (
      hasBlockedLanguage(
        [name, email, phone, hobbies, done, howFar, labelStart].join("\n"),
      )
    ) {
      setBlocked(true);
      say(BLOCKED_LANGUAGE_NOTE, true);
      return;
    }

    const gen = ++saveGen.current;
    saveAbort.current?.abort();
    const ac = new AbortController();
    saveAbort.current = ac;
    lock.current = true;
    setBusy(true);
    say(null);
    let lat = geo?.lat;
    let lng = geo?.lng;
    let label = labelStart;
    const known = knownCity(label);
    if (known) {
      label = known.label.split(",")[0]?.trim() || known.label;
      if (lat == null || lng == null) {
        lat = known.lat;
        lng = known.lng;
      }
    } else if ((lat == null || lng == null) && label) {
      try {
        const res = await fetchRetry(`/api/geocode?q=${encodeURIComponent(label)}`, {
          signal: ac.signal,
        });
        const data = (await res.json()) as {
          lat?: number;
          lng?: number;
          label?: string;
          error?: string;
        };
        if (gen !== saveGen.current || ac.signal.aborted) return;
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
        if (gen !== saveGen.current || ac.signal.aborted) return;
        say("I couldn’t look that city up.", true);
        lock.current = false;
        setBusy(false);
        return;
      }
    }

    if (gen !== saveGen.current || ac.signal.aborted) return;
    label = label.split(",")[0]?.trim() || label;

    await syncServerClock();
    if (gen !== saveGen.current || ac.signal.aborted) return;
    const saved = setProfile({
      name: name.trim(),
      email: tidyEmail(email).toLowerCase(),
      phone: phone.trim(),
      locationPref: label || geo?.label || "",
      workStyle: "any",
      interests: [],
      maxDistance: readDistance(howFar) ?? undefined,
      distanceUnit: unit === "mi" || unit === "km" ? unit : undefined,
      hobbies: hobbies.trim(),
      photo: photo || undefined,
      availability: state.profile?.availability,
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
    if (gen !== saveGen.current || ac.signal.aborted) return;
    if (!saved) {
      say("Type a city so I know where to look.", true);
      lock.current = false;
      setBusy(false);
      return;
    }
    clearOnboardingDraft();
    lock.current = false;
    setBusy(false);
    router.push("/stack");
  }

  if (!hydrated) {
    return (
      <AppShell showNav={false}>
        <p className="py-24 text-[var(--muted)]">loading…</p>
      </AppShell>
    );
  }

  const hobbyLine = practiceLine(hobbies);
  const cityReady = city.trim().length > 1 || Boolean(geo);
  const showYou = alreadyReady || panel === "you";
  const showSearch = alreadyReady || panel === "search";
  const canAdvanceYou =
    !blocked && !busy && identityReady();
  const canSave =
    !blocked &&
    !busy &&
    identityReady() &&
    readDistance(howFar) != null &&
    (unit === "mi" || unit === "km") &&
    cityReady;

  return (
    <AppShell showNav={alreadyReady}>
      <form className="mx-auto flex w-full max-w-lg flex-1 flex-col" onSubmit={saveAccount}>
        <h1 className="page-title">your account</h1>
        <p className="page-lede mt-3">
          {showSearch && !showYou
            ? "What you like, what you’ve done, and how far you’re willing to travel."
            : "Name, email, phone, and a photo go on the notes you send."}
        </p>

        {!alreadyReady && (
          <>
            <p className="eyebrow mt-6">{panel === "you" ? "1 of 2" : "2 of 2"}</p>
            <div className="progress-track mt-3" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: panel === "you" ? "50%" : "100%" }}
              />
            </div>
          </>
        )}

        {showYou && (
          <>
            <label className="mt-8 text-sm font-semibold text-[var(--ink)]" htmlFor="account-name">
              full name
            </label>
            <input
              id="account-name"
              key={`name-${fieldKey}`}
              className="field mt-2"
              value={name}
              autoComplete="name"
              maxLength={80}
              onChange={(event) => take(event.target.value, setName)}
            />

            <label className="mt-5 text-sm font-semibold text-[var(--ink)]" htmlFor="account-email">
              email
            </label>
            <input
              id="account-email"
              className="field mt-2"
              type="email"
              value={email}
              autoComplete="email"
              inputMode="email"
              maxLength={120}
              placeholder="you@gmail.com"
              onChange={(event) => take(event.target.value, setEmail)}
            />
            <p className="mt-2 text-sm text-[var(--muted)]">
              Notes and “from your account” use this address.
            </p>

            <label className="mt-5 text-sm font-semibold text-[var(--ink)]" htmlFor="account-phone">
              phone
            </label>
            <input
              id="account-phone"
              key={`phone-${fieldKey}`}
              className="field mt-2"
              type="tel"
              value={phone}
              autoComplete="tel"
              inputMode="tel"
              maxLength={40}
              placeholder="a number they can text or call"
              onChange={(event) => take(event.target.value, setPhone)}
            />

            <div className="mt-5">
              <p className="text-sm font-semibold text-[var(--ink)]">photo of you</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Optional. Attach it in your mail app when you send.
              </p>
              <div className="photo-slot mt-3">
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
          </>
        )}

        {showSearch && (
          <div className={alreadyReady ? "account-section" : "mt-2"}>
            {alreadyReady && (
              <>
                <h2 className="font-display text-2xl font-semibold tracking-[-0.03em]">
                  for the job search
                </h2>
                <p className="page-lede mt-2">
                  What you like, what you’ve done, and how far you’re willing to travel.
                </p>
              </>
            )}

            <label
              className={`${alreadyReady ? "mt-6" : "mt-6"} text-sm font-semibold text-[var(--ink)]`}
              htmlFor="account-hobbies"
            >
              what do you like doing?
            </label>
            <textarea
              id="account-hobbies"
              key={`hobbies-${fieldKey}`}
              className="field mt-2 min-h-28"
              value={hobbies}
              maxLength={500}
              placeholder="baking, soccer"
              onChange={(event) => take(event.target.value, setHobbies)}
            />
            {hobbyLine && !alert && (
              <p className="mt-2 text-sm text-[var(--muted)]">{hobbyLine}</p>
            )}

            <label className="mt-5 text-sm font-semibold text-[var(--ink)]" htmlFor="account-done">
              what have you done so far?
            </label>
            <textarea
              id="account-done"
              key={`done-${fieldKey}`}
              className="field mt-2 min-h-32"
              value={done}
              maxLength={4000}
              placeholder="a job, a class, or something you made"
              onChange={(event) => take(event.target.value, setDone)}
            />

            <label
              className="mt-5 text-sm font-semibold text-[var(--ink)]"
              htmlFor="account-distance"
            >
              how far can you travel for a job?
            </label>
            <input
              id="account-distance"
              key={`far-${fieldKey}`}
              className="field mt-2"
              value={howFar}
              inputMode="numeric"
              maxLength={40}
              placeholder="10"
              onChange={(event) => take(event.target.value, setHowFar)}
            />
            <div className="mt-3 flex gap-2">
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

            <label className="mt-5 text-sm font-semibold text-[var(--ink)]" htmlFor="account-city">
              where are you?
            </label>
            <input
              id="account-city"
              key={`city-${fieldKey}`}
              className="field mt-2"
              value={city}
              maxLength={80}
              placeholder="the city you’re in"
              autoComplete="address-level2"
              onChange={(event) => take(event.target.value, setCity)}
            />
            <button type="button" className="btn-ghost mt-4" onClick={shareLocation}>
              use where I am
            </button>
          </div>
        )}

        {note && alert && (
          <p className="notice mt-6" role="alert">
            {note}
          </p>
        )}
        {note && !alert && note !== city.trim() && (
          <p className="mt-4 text-sm text-[var(--muted)]">{note}</p>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-4">
          {!alreadyReady && panel === "search" && (
            <button
              type="button"
              className="btn-text"
              onClick={() => {
                saveGen.current += 1;
                lock.current = false;
                setBusy(false);
                setPanel("you");
                say(null);
              }}
            >
              back
            </button>
          )}
          <button
            type="submit"
            className="btn-primary min-w-44"
            disabled={
              !alreadyReady && panel === "you"
                ? !canAdvanceYou
                : !canSave
            }
          >
            {busy
              ? "saving…"
              : !alreadyReady && panel === "you"
                ? "next"
                : alreadyReady
                  ? "save and open deck"
                  : "save and see jobs"}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
