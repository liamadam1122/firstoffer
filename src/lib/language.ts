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

/** Whole words, plus letters spelled out with spaces ("f u c k"). */
function wordsOf(input: string): string[] {
  const words: string[] = [];
  let letters: string[] = [];
  const flush = () => {
    if (!letters.length) return;
    words.push(letters.join(""));
    letters = [];
  };
  for (const piece of input.split(/\s+/)) {
    const word = token(piece);
    if (!word) {
      flush();
      continue;
    }
    if (word.length === 1) {
      letters.push(word);
      continue;
    }
    flush();
    words.push(word);
  }
  flush();
  return words;
}

function blockedWord(word: string): boolean {
  return TOKEN.some((pattern) => pattern.test(word));
}

/** True when the text contains a slur or a swear. Ordinary words stay. */
export function hasBlockedLanguage(input: string): boolean {
  return wordsOf(input).some((word) => blockedWord(word));
}

/**
 * Drop blocked words. The field keeps the rest of the answer.
 * The notice is separate, so the blocked word is not the message.
 */
export function withoutBlockedLanguage(input: string): string {
  const parts = input.split(/(\s+)/);
  const out: string[] = [];
  let buf: string[] = [];
  let letters: string[] = [];
  const flush = () => {
    const spelled = letters.join("");
    const drop = letters.length >= 2 && blockedWord(spelled);
    if (!drop) out.push(...buf);
    buf = [];
    letters = [];
  };
  for (const piece of parts) {
    if (/^\s+$/.test(piece)) {
      if (letters.length) buf.push(piece);
      else out.push(piece);
      continue;
    }
    const word = token(piece);
    if (word.length === 1) {
      buf.push(piece);
      letters.push(word);
      continue;
    }
    flush();
    if (word && blockedWord(word)) continue;
    out.push(piece);
  }
  flush();
  const cleaned = out
    .join("")
    .replace(/[^\S\n]{2,}/g, " ")
    .replace(/^[^\S\n]+/, "")
    .replace(/[^\S\n]+$/, "");
  return cleaned.trim() ? cleaned : "";
}

/**
 * Calm and firm, in the same spirit as Discord (“could not be delivered”),
 * TikTok (“isn’t allowed… Community Guidelines”), and Instagram’s comment warning.
 * The blocked word is not repeated.
 */
export const BLOCKED_LANGUAGE_NOTE =
  "I took that word out. Leave it out, then you can keep going.";

const PRACTICE_LINES: { words: RegExp; line: string }[] = [
  {
    words:
      /\b(cook(?:ing|s|ed)?|bak(?:e|ed|ing|es|er|ery)|pastry|kitchen|chefs?)\b/i,
    line: "That’s a lot of time in the kitchen.",
  },
  {
    words:
      /\b(sports?|soccer|football|basketball|tennis|running|swimming|gym|cycling|climbing|yoga|baseball|hockey|volleyball|track|athletes?)\b/i,
    line: "That’s a long time showing up for it.",
  },
  {
    words:
      /\b(music|guitar|piano|violin|drums|singing|singers?|bands?|ukulele|saxophone)\b/i,
    line: "That’s a long time playing.",
  },
];

const OTHER_PRACTICE_LINE = "That’s a lot of time put into it.";

/** One short line, only when they name years, and it follows the hobby. */
export function practiceLine(input: string): string | null {
  const text = input.trim();
  if (text.length < 12 || hasBlockedLanguage(text)) return null;
  // "I hate cooking" is not a compliment about the kitchen.
  if (/\b(hate|hates|hated|don't|dont|do not|can't|cannot|never|not|dislike|boring)\b/i.test(text)) {
    return null;
  }
  const match = text.match(/\b(\d+)\s*(?:\+\s*)?(?:years?|yrs?)\b/i);
  if (!match) return null;
  const years = Number(match[1]);
  if (!Number.isFinite(years) || years < 2 || years > 80) return null;
  const rest = text.replace(match[0], "").replace(/[^a-z]/gi, "");
  if (rest.length < 4) return null;
  const hit = PRACTICE_LINES.find((item) => item.words.test(text));
  return hit ? hit.line : OTHER_PRACTICE_LINE;
}

