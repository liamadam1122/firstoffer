/**
 * What the deck shows. "reach" (the default): only jobs and places with a
 * public email or phone, so the application goes straight to them from the app.
 * "hiring": only real hiring posts. "both": everything, places included.
 * Saved on this device.
 */
export type DeckShow = "reach" | "hiring" | "both";

// New key (2026-12-15): everyone starts on "reach" once, whatever they had before.
const KEY = "firstoffer-deck-show-v2";

function parse(value: string | null): DeckShow {
  return value === "hiring" || value === "both" ? value : "reach";
}
const listeners = new Set<() => void>();

export function readDeckShow(): DeckShow {
  if (typeof window === "undefined") return "reach";
  try {
    return parse(window.localStorage.getItem(KEY));
  } catch {
    return "reach";
  }
}

export function setDeckShow(value: DeckShow) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // Private mode: still switch for this visit.
  }
  memo = value;
  for (const fn of listeners) fn();
}

let memo: DeckShow | null = null;
export function deckShowSnapshot(): DeckShow {
  if (memo == null) memo = readDeckShow();
  return memo;
}

export function subscribeDeckShow(fn: () => void) {
  listeners.add(fn);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      memo = readDeckShow();
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}
