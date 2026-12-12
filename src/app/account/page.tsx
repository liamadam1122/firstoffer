"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { TastePicker } from "@/components/TastePicker";
import { AccountCard } from "@/components/auth/AccountCard";
import { useAccount } from "@/lib/auth/account";
import { IconArrowRight, IconLock, IconPin, IconUser } from "@/components/Icons";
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
import { PAYWALL_ON } from "@/lib/paywall";
import type { Facet, Lang } from "@/lib/taste";
import { profileReady, type Profile } from "@/lib/types";
import { HOBBY_COOLDOWN_DAYS, formatDay, nextHobbyChange } from "@/lib/profile-lock";

function alreadyReadyEarly(profile: Profile | null | undefined): boolean {
  return profileReady(profile ?? null);
}

export default function AccountPage() {
  const router = useRouter();
  const hydrated = useHasHydrated();
  const state = useAppState();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [photo, setPhoto] = useState("");
  const [hobbies, setHobbies] = useState("");
  const [into, setInto] = useState<Facet[]>([]);
  const [languages, setLanguages] = useState<Lang[]>([]);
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
      setInto(profile.into ?? []);
      setLanguages(profile.languages ?? []);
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
      setInto(draft.into ?? []);
      setLanguages(draft.languages ?? []);
      setDone(draft.done);
      setHowFar(draft.howFar);
      setUnit(draft.unit);
      setCity(draft.city);
      setGeo(draft.geo);
    }
    setSeeded(true);
  }, [hydrated, seeded, state.profile]);

  // Name and email belong to the account: once someone is signed in (or has
  // finished signup) they show here locked, and the account's values win.
  const account = useAccount();
  const accountEmail = account.user?.email ?? "";
  const accountName = account.user?.name ?? "";
  const savedProfile = state.profile;
  const nameLocked = Boolean(accountName || (alreadyReadyEarly(savedProfile) && savedProfile?.name));
  const emailLocked = Boolean(accountEmail || (alreadyReadyEarly(savedProfile) && savedProfile?.email));
  useEffect(() => {
    if (!seeded) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (accountEmail) setEmail(accountEmail);
    if (accountName) setName(accountName);
  }, [seeded, accountEmail, accountName]);
  const hobbyLockUntil = alreadyReadyEarly(savedProfile) ? nextHobbyChange(savedProfile) : null;

  useEffect(() => {
    if (!seeded) return;
    writeOnboardingDraft({
      step: 0,
      name,
      email,
      phone,
      photo,
      hobbies,
      into,
      languages,
      done,
      howFar,
      unit,
      city,
      geo,
    });
  }, [seeded, name, email, phone, photo, hobbies, into, languages, done, howFar, unit, city, geo]);

  function say(text: string | null, asAlert = false) {
    setNote(text);
    setAlert(asAlert);
  }

  /** Fills the city from coordinates. `approximate` = from the network, not GPS. */
  async function applyCoords(lat: number, lng: number, approximate: boolean) {
    if (lock.current) return;
    setGeo({ lat, lng });
    let short = "";
    try {
      const res = await fetchRetry(`/api/geocode?lat=${lat}&lng=${lng}`);
      if (res.ok) {
        const data = (await res.json()) as { label?: string };
        if (data.label && !hasBlockedLanguage(data.label)) {
          short = data.label.split(",")[0]?.trim() || data.label;
        }
      }
    } catch {
      // coords are enough
    }
    if (lock.current) return;
    if (short) {
      setCity(short);
      setGeo({ lat, lng, label: short });
    }
    if (approximate) {
      say(
        short
          ? `Around ${short}, from your connection. Type the city if that’s wrong.`
          : "Using your rough area from your connection. Type the city to be exact.",
      );
    } else {
      say(short || "Got it. Using your location.");
    }
  }

  /** Desktop apps, a denied prompt or location services off: use the network's rough area. */
  async function approximateLocation() {
    try {
      const res = await fetchRetry("/api/locate");
      const data = (await res.json()) as { found?: boolean; lat?: number; lng?: number };
      if (data.found && typeof data.lat === "number" && typeof data.lng === "number") {
        await applyCoords(data.lat, data.lng, true);
        return;
      }
    } catch {
      // fall through
    }
    say("Couldn’t find where you are. Type the city.", true);
  }

  function shareLocation() {
    if (lock.current || locating.current) return;
    locating.current = true;
    say("Finding where you are…");
    const done = () => {
      locating.current = false;
    };
    if (!navigator.geolocation) {
      void approximateLocation().finally(done);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void applyCoords(pos.coords.latitude, pos.coords.longitude, false).finally(done);
      },
      () => {
        void approximateLocation().finally(done);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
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

  /** Stamp a change to hobbies/experience after signup; first-time entry doesn't count. */
  function hobbiesChangedAtFor(): string | undefined {
    const before = state.profile;
    if (!alreadyReady || !before) return before?.hobbiesChangedAt;
    const changed =
      (before.hobbies || "").trim() !== hobbies.trim() || (before.resumeText || "").trim() !== done.trim();
    return changed ? serverNowISO() : before.hobbiesChangedAt;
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
        say("Add the email you want employers to reply to.", true);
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
    say("Add the email you want employers to reply to.", true);
    return;
  }
  if (!phone.trim() || phone.replace(/\D/g, "").length < 7) {
    say("Add a phone number they can reach.", true);
    return;
  }
    if (readDistance(howFar) == null || (unit !== "mi" && unit !== "km")) {
      say("Pick a distance from 1 to 100, like 10, and choose miles or kilometers.", true);
      return;
    }
    if (!labelStart && !geo) {
      say("Type a town or city so we know where to look.", true);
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
        say("We couldn’t find that place. Check the spelling, or use your location.", true);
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
      into,
      languages,
      hoursWanted: state.profile?.hoursWanted,
      likes: state.profile?.likes,
      willDo: state.profile?.willDo,
      photo: photo || undefined,
      availability: state.profile?.availability,
      resumeText: done.trim(),
      createdAt: state.profile?.createdAt || serverNowISO(),
      hobbiesChangedAt: hobbiesChangedAtFor(),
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
      say("Type a town or city so we know where to look.", true);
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
        <p className="py-24 text-[var(--muted)]">Loading…</p>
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
        <p className="eyebrow">
          {alreadyReady ? "your account" : panel === "you" ? "step 1 of 2 · about you" : "step 2 of 2 · your search"}
        </p>
        <h1 className="page-title mt-2">
          {alreadyReady ? (
            "Your details"
          ) : panel === "you" ? (
            <>
              First, <em>who’s applying?</em>
            </>
          ) : (
            <>
              Now, <em>where should we look?</em>
            </>
          )}
        </h1>
        <p className="page-lede mt-3">
          {showSearch && !showYou
            ? "What you like, what you’ve done, and how far you’ll travel. We use it to rank jobs and write your emails."
            : "Your name, email and phone go at the bottom of every application, so employers can reach you."}
        </p>

        {alreadyReady && (
          <div className="mt-6">
            <AccountCard />
          </div>
        )}

        {!alreadyReady && (
          <>
            <div className="progress-track mt-5" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: panel === "you" ? "50%" : "100%" }}
              />
            </div>
          </>
        )}

        {showYou && (
          <>
            <label className="field-label mt-6" htmlFor="account-name">
              Full name
            </label>
            <div className="relative">
              <input
                id="account-name"
                key={`name-${fieldKey}`}
                className="field mt-2"
                value={name}
                autoComplete="name"
                maxLength={80}
                readOnly={nameLocked}
                aria-describedby={nameLocked ? "identity-locked" : undefined}
                data-locked={nameLocked || undefined}
                onChange={(event) => take(event.target.value, setName)}
              />
              {nameLocked && <IconLock size={15} className="field-lock" />}
            </div>

            <label className="field-label mt-6" htmlFor="account-email">
              Email
            </label>
            <div className="relative">
              <input
                id="account-email"
                className="field mt-2"
                type="email"
                value={email}
                autoComplete="email"
                inputMode="email"
                maxLength={120}
                placeholder="you@gmail.com"
                readOnly={emailLocked}
                aria-describedby={emailLocked ? "identity-locked" : undefined}
                data-locked={emailLocked || undefined}
                onChange={(event) => take(event.target.value, setEmail)}
              />
              {emailLocked && <IconLock size={15} className="field-lock" />}
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]" id="identity-locked">
              {nameLocked || emailLocked
                ? "Applications are signed with this name and sent from this address. They come from your account, so they can’t be changed."
                : "Applications are sent from this address."}
            </p>

            <label className="field-label mt-6" htmlFor="account-phone">
              Phone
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
              placeholder="A number they can text or call"
              onChange={(event) => take(event.target.value, setPhone)}
            />

            <div className="mt-5">
              <p className="field-label">Photo (optional)</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Some places like to see who’s applying. You attach it yourself when you send.
              </p>
              <div className="photo-slot mt-3" data-filled={photo ? "true" : undefined}>
                {photo ? (
                  <img src={photo} alt="your photo" />
                ) : (
                  <IconUser size={34} className="text-[var(--muted)]" />
                )}
              </div>
              <button
                type="button"
                className="btn-ghost mt-4"
                onClick={() => fileRef.current?.click()}
              >
                {photo ? "Change photo" : "Add a photo"}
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
                <h2 className="font-display text-[1.7rem] font-bold tracking-[-0.03em]">
                  Your search
                </h2>
                <p className="page-lede mt-2">
                  What you like, what you’ve done, and how far you’ll travel.
                </p>
              </>
            )}

            <div className="mt-6">
              <TastePicker
                idPrefix="account"
                into={into}
                languages={languages}
                onInto={setInto}
                onLanguages={setLanguages}
              />
            </div>

            <label
              className="field-label mt-6 block"
              htmlFor="account-hobbies"
            >
              Anything else you like doing?
            </label>
            {alreadyReady && (
              <p className="hobby-lock-note mt-3" role="status">
                <IconLock size={13} />
                {hobbyLockUntil
                  ? `Your hobbies and experience can change again on ${formatDay(hobbyLockUntil)}.`
                  : `You can update hobbies and experience once every ${HOBBY_COOLDOWN_DAYS} days, so take a moment to get them right.`}
              </p>
            )}
            <textarea
              id="account-hobbies"
              key={`hobbies-${fieldKey}`}
              className="field mt-2 min-h-28"
              value={hobbies}
              readOnly={Boolean(hobbyLockUntil)}
              data-locked={hobbyLockUntil ? true : undefined}
              maxLength={500}
              placeholder="Baking, soccer, helping at my cousin’s shop…"
              onChange={(event) => take(event.target.value, setHobbies)}
            />
            {hobbyLine && !alert && (
              <p className="mt-2 text-sm text-[var(--muted)]">{hobbyLine}</p>
            )}

            <label className="field-label mt-6" htmlFor="account-done">
              What have you done so far?
            </label>
            <textarea
              id="account-done"
              key={`done-${fieldKey}`}
              className="field mt-2 min-h-32"
              value={done}
              readOnly={Boolean(hobbyLockUntil)}
              data-locked={hobbyLockUntil ? true : undefined}
              maxLength={4000}
              placeholder="Babysitting, a school project, a summer job, a team you’re on…"
              onChange={(event) => take(event.target.value, setDone)}
            />

            <label
              className="field-label mt-6"
              htmlFor="account-distance"
            >
              How far can you travel?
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
                Miles
              </button>
              <button
                type="button"
                className="chip"
                data-active={unit === "km"}
                aria-pressed={unit === "km"}
                onClick={() => setUnit("km")}
              >
                Kilometers
              </button>
            </div>

            <label className="field-label mt-6" htmlFor="account-city">
              Where are you?
            </label>
            <input
              id="account-city"
              key={`city-${fieldKey}`}
              className="field mt-2"
              value={city}
              maxLength={80}
              placeholder="Your town or city"
              autoComplete="address-level2"
              onChange={(event) => take(event.target.value, setCity)}
            />
            <button type="button" className="btn-ghost mt-4" onClick={shareLocation}>
              <IconPin size={18} />
              Use my location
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
              Back
            </button>
          )}
          <button
            type="submit"
            className="btn-pop min-w-44"
            disabled={
              !alreadyReady && panel === "you"
                ? !canAdvanceYou
                : !canSave
            }
          >
            {busy ? (
              "Saving…"
            ) : (
              <>
                {!alreadyReady && panel === "you"
                  ? "Next"
                  : alreadyReady
                    ? "Save changes"
                    : "Show me jobs"}
                <IconArrowRight size={18} className="btn-arrow" />
              </>
            )}
          </button>
        </div>
        {alreadyReady && (
          <div className="account-section mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {PAYWALL_ON && (
              <Link href="/billing" className="btn-text">
                Plan and billing
              </Link>
            )}
            <Link href="/download" className="btn-text">
              Get the app
            </Link>
            <Link href="/feedback" className="btn-text">
              Send feedback
            </Link>
          </div>
        )}
      </form>
    </AppShell>
  );
}
