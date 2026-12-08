const TOKEN = [
  /^f+u+c+k+(?:ing|er|ers|ed|s)?$/,
  /^motherf+u+c+k+(?:er|ers|ing|s)?$/,
  /^s+h+i+t+(?:ty|s|ting)?$/,
  /^bulls+h+i+t+$/,
  /^b+i+t+c+h+(?:es|y)?$/,
  /^assholes?$/,
  /^asses$/,
  /^ass$/,
  /^bastards?$/,
  /^dickheads?$/,
  /^cocks?$/,
  /^puss(?:y|ies)$/,
  /^cunts?$/,
  /^whores?$/,
  /^sluts?$/,
  /^f+a+g+s?$/,
  /^f+a+g+g+o+t+s?$/,
  /^n+i+g+g+$/,
  /^n+i+g+g+e+r+s?$/,
  /^n+i+g+g+a+s?$/,
  /^retards?$/,
  /^retarded$/,
  /^kikes?$/,
  /^spics?$/,
  /^chinks?$/,
  /^dykes?$/,
  /^trann(?:y|ies)$/,
  /^fck$/,
  /^fuk$/,
  /^fuq$/,
  /^phuck$/,
];

function token(piece: string): string {
  return piece
    .toLowerCase()
    .replace(/[@4]/g, "a")
    .replace(/3/g, "e")
    .replace(/[1!|]/g, "i")
    .replace(/0/g, "o")
    .replace(/\$/g, "s")
    .replace(/[^a-z]/g, "");
}

/** True when the text contains a slur or a swear. Ordinary words stay. */
export function hasBlockedLanguage(input: string): boolean {
  const parts = input.split(/\s+/);
  for (const piece of parts) {
    const word = token(piece);
    if (!word) continue;
    if (TOKEN.some((pattern) => pattern.test(word))) return true;
  }
  return false;
}

/**
 * Drop blocked words. The field keeps the rest of the answer.
 * The notice is separate, so the blocked word is not the message.
 */
export function withoutBlockedLanguage(input: string): string {
  const cleaned = input
    .split(/(\s+)/)
    .filter((piece) => {
      if (/^\s+$/.test(piece)) return true;
      const word = token(piece);
      if (!word) return true;
      return !TOKEN.some((pattern) => pattern.test(word));
    })
    .join("")
    .replace(/[^\S\n]{2,}/g, " ")
    .replace(/^[^\S\n]+/, "");
  return cleaned.trim() ? cleaned : "";
}

/**
 * Calm and firm, in the same spirit as Discord (“could not be delivered”),
 * TikTok (“isn’t allowed… Community Guidelines”), and Instagram’s comment warning.
 * The blocked word is not repeated.
 */
export const BLOCKED_LANGUAGE_NOTE =
  "This language isn’t allowed. It was removed. Change the text to continue.";

const PRACTICE_LINES: { words: RegExp; line: string }[] = [
  {
    words:
      /\b(cook(?:ing|s|ed)?|bak(?:e|ed|ing|es|er|ery)|pastry|kitchen|chefs?)\b/i,
    line: "nice, that much time in the kitchen.",
  },
  {
    words:
      /\b(sports?|soccer|football|basketball|tennis|running|swimming|gym|cycling|climbing|yoga|baseball|hockey|volleyball|track|athletes?)\b/i,
    line: "nice, that’s years of showing up.",
  },
  {
    words:
      /\b(music|guitar|piano|violin|drums|singing|singers?|bands?|ukulele|saxophone)\b/i,
    line: "nice, that’s a long stretch of playing.",
  },
];

const OTHER_PRACTICE_LINE = "nice, that’s real time put in.";

/** One short line, only when they name years, and it follows the hobby. */
export function practiceLine(input: string): string | null {
  const text = input.trim();
  if (text.length < 12 || hasBlockedLanguage(text)) return null;
  const match = text.match(/\b(\d+)\s*(?:\+\s*)?(?:years?|yrs?)\b/i);
  if (!match) return null;
  const years = Number(match[1]);
  if (!Number.isFinite(years) || years < 2 || years > 80) return null;
  const rest = text.replace(match[0], "").replace(/[^a-z]/gi, "");
  if (rest.length < 4) return null;
  const hit = PRACTICE_LINES.find((item) => item.words.test(text));
  return hit ? hit.line : OTHER_PRACTICE_LINE;
}

/** "20" or "20 minutes". Anything else is not a trip length. */
export function readMinutes(input: string): number | null {
  const text = input.trim();
  if (!text) return null;
  const match = text.match(/^(\d{1,3})(?:\s*(?:min|mins|minute|minutes))?$/i);
  if (!match) return null;
  const n = Number(match[1]);
  if (n < 1 || n > 180) return null;
  return n;
}
