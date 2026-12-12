"use client";

import { FACETS, LANGUAGES, type Facet, type Lang } from "@/lib/taste";
import { PAYWALL_ON } from "@/lib/paywall";

function toggle<T>(list: T[], id: T): T[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

/** "I'm into …" and "I speak …" chips. Shared by the account form and the tune sheet. */
export function TastePicker({
  into,
  languages,
  onInto,
  onLanguages,
  idPrefix = "taste",
}: {
  into: Facet[];
  languages: Lang[];
  onInto: (next: Facet[]) => void;
  onLanguages: (next: Lang[]) => void;
  idPrefix?: string;
}) {
  return (
    <>
      <p className="field-label" id={`${idPrefix}-into`}>
        What are you into?
      </p>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {PAYWALL_ON ? "Pick as many as you like. Subscribers get these places first." : "Pick as many as you like. We’ll put these places first."}
      </p>
      <div className="chip-row mt-3" role="group" aria-labelledby={`${idPrefix}-into`}>
        {FACETS.map((facet) => {
          const on = into.includes(facet.id);
          return (
            <button
              key={facet.id}
              type="button"
              className="chip chip-sm"
              data-active={on}
              aria-pressed={on}
              onClick={() => onInto(toggle(into, facet.id))}
            >
              {facet.label}
            </button>
          );
        })}
      </div>

      <p className="field-label mt-6" id={`${idPrefix}-langs`}>
        Languages you speak
      </p>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Ads that ask for one of these move up. Ads that need one you don’t speak move down.
      </p>
      <div className="chip-row mt-3" role="group" aria-labelledby={`${idPrefix}-langs`}>
        {LANGUAGES.map((lang) => {
          const on = languages.includes(lang.id);
          return (
            <button
              key={lang.id}
              type="button"
              className="chip chip-sm"
              data-active={on}
              aria-pressed={on}
              onClick={() => onLanguages(toggle(languages, lang.id))}
            >
              {lang.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
