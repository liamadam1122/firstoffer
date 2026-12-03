"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { BrandMark } from "@/components/BrandMark";
import { setProfile } from "@/lib/store";
import {
  INTEREST_OPTIONS,
  type Interest,
  type WorkStyle,
} from "@/lib/types";

const STEPS = ["name", "where", "interests"] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [locationPref, setLocationPref] = useState("");
  const [workStyle, setWorkStyle] = useState<WorkStyle>("any");
  const [interests, setInterests] = useState<Interest[]>([]);

  const canContinue = useMemo(() => {
    if (step === 0) return name.trim().length > 1;
    if (step === 1) return locationPref.trim().length > 1;
    return interests.length > 0;
  }, [step, name, locationPref, interests]);

  function toggleInterest(id: Interest) {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function finish() {
    setProfile({
      name: name.trim(),
      locationPref: locationPref.trim(),
      workStyle,
      interests,
      resumeText: "",
      createdAt: new Date().toISOString(),
    });
    router.push("/resume");
  }

  return (
    <AppShell showNav={false}>
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-6">
        <BrandMark size="md" />
        <p className="mt-2 text-sm text-white/50">
          step {step + 1} / {STEPS.length} · keep it casual
        </p>

        <div className="mt-8">
          {step === 0 && (
            <div className="rise-in">
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                what do we call you?
              </h2>
              <p className="mt-2 text-white/60">first name is fine. moms call you by full government name — we won&apos;t.</p>
              <input
                className="field mt-6"
                placeholder="ex: liam"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
          )}

          {step === 1 && (
            <div className="rise-in">
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                where do you wanna work?
              </h2>
              <p className="mt-2 text-white/60">
                city, metro, or “remote anywhere US.” we’ll bias the stack.
              </p>
              <input
                className="field mt-6"
                placeholder="ex: NYC / remote / bay area"
                value={locationPref}
                onChange={(e) => setLocationPref(e.target.value)}
                autoFocus
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    ["any", "flexible"],
                    ["remote", "remote"],
                    ["hybrid", "hybrid"],
                    ["onsite", "onsite"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className="chip"
                    data-active={workStyle === id}
                    onClick={() => setWorkStyle(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="rise-in">
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                what are you into?
              </h2>
              <p className="mt-2 text-white/60">pick a few. we’ll surface roles that don’t feel random.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="chip"
                    data-active={interests.includes(opt.id)}
                    onClick={() => toggleInterest(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-10 flex items-center justify-between gap-3">
          <button
            type="button"
            className="btn-ghost"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            back
          </button>
          <button
            type="button"
            className="btn-primary disabled:opacity-40"
            disabled={!canContinue}
            onClick={() => {
              if (step < STEPS.length - 1) setStep((s) => s + 1);
              else finish();
            }}
          >
            {step === STEPS.length - 1 ? "paste resume →" : "continue"}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
