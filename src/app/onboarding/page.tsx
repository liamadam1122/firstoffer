"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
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
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10 sm:ml-0 sm:mr-auto">
        <p className="eyebrow">
          {step + 1} / {STEPS.length}
        </p>
        <div className="progress-track mt-3 max-w-[7.5rem]">
          <div
            className="progress-fill"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="mt-10">
          {step === 0 && (
            <div>
              <h2 className="page-title">what do we call you?</h2>
              <p className="page-lede mt-4">
                first name is chill. we&apos;re not your registrar.
              </p>
              <input
                className="field mt-8"
                placeholder="liam"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="page-title">where do you wanna work?</h2>
              <p className="page-lede mt-4">
                city, metro, or just “remote.” we&apos;ll tilt the stack that way.
              </p>
              <input
                className="field mt-8"
                placeholder="NYC / remote / bay"
                value={locationPref}
                onChange={(e) => setLocationPref(e.target.value)}
                autoFocus
              />
              <div className="mt-5 flex flex-wrap gap-2">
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
            <div>
              <h2 className="page-title">what are you into?</h2>
              <p className="page-lede mt-4">
                grab a few lanes. random roles are the whole problem we&apos;re trying to skip.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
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

        <div className="btn-row mt-12 flex items-center justify-between gap-3">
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
            className="btn-primary"
            disabled={!canContinue}
            onClick={() => {
              if (step < STEPS.length - 1) setStep((s) => s + 1);
              else finish();
            }}
          >
            {step === STEPS.length - 1 ? "paste resume" : "continue"}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
