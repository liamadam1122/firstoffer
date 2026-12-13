/**
 * What the deck shows: only real hiring posts (job ads and ads saying "we're
 * hiring"), or those plus nearby places that may hire. Saved on this device.
 */
export type DeckShow = "hiring" | "both";

const KEY = "firstoffer-deck-show";
const listeners = new Set<() => void>();

export function readDeckShow(): DeckShow {
  if (typeof window === "undefined") return "both";
  try {
    return window.localStorage.getItem(KEY) === "hiring" ? "hiring" : "both";
  } catch {
    return "both";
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
