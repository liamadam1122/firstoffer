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

function isBlockedWord(word: string): boolean {
  return Boolean(word) && TOKEN.some((pattern) => pattern.test(word));
}

/**
 * Collapse runs of single-letter tokens so "f u c k" reads as "fuck".
 * Longer words stay separate.
 */
function collapsedTokens(parts: string[]): string[] {
  const out: string[] = [];
  let run = "";
  for (const piece of parts) {
    const word = token(piece);
    if (!word) {
      if (run) {
        out.push(run);
        run = "";
      }
      continue;
    }
    if (word.length === 1) {
      run += word;
      continue;
    }
    if (run) {
      out.push(run);
      run = "";
    }
    out.push(word);
  }
  if (run) out.push(run);
  return out;
}

/** True when the text contains a slur or a swear. Ordinary words stay. */
export function hasBlockedLanguage(input: string): boolean {
  const parts = input.split(/\s+/).filter(Boolean);
  for (const piece of parts) {
    if (isBlockedWord(token(piece))) return true;
  }
  for (const word of collapsedTokens(parts)) {
    if (isBlockedWord(word)) return true;
  }
  return false;
}

/**
 * Drop blocked words, including letter-spaced forms like "f u c k".
 * The field keeps the rest of the answer.
 */
export function withoutBlockedLanguage(input: string): string {
  const raw = input.split(/(\s+)/);
  const pieces = raw.filter((piece) => !/^\s+$/.test(piece));
  const keep = new Array(pieces.length).fill(true);

  for (let i = 0; i < pieces.length; i++) {
    if (isBlockedWord(token(pieces[i]))) keep[i] = false;
  }

  let i = 0;
  while (i < pieces.length) {
    const word = token(pieces[i]);
    if (word.length !== 1) {
      i += 1;
      continue;
    }
    let j = i;
    let run = "";
    while (j < pieces.length && token(pieces[j]).length === 1) {
      run += token(pieces[j]);
      j += 1;
    }
    if (isBlockedWord(run)) {
      for (let k = i; k < j; k++) keep[k] = false;
    }
    i = j;
  }

  let pieceIndex = 0;
  const cleaned = raw
    .map((piece) => {
      if (/^\s+$/.test(piece)) return piece;
      const ok = keep[pieceIndex++];
      return ok ? piece : "";
    })
    .join("")
    .replace(/[^\S\n]{2,}/g, " ")
    .replace(/^[^\S\n]+/, "")
    .replace(/[^\S\n]+$/g, "");
  return cleaned.trim() ? cleaned : "";
}

/**
 * Calm and firm, in the same spirit as Discord (“could not be delivered”),
 * TikTok (“isn’t allowed… Community Guidelines”), and Instagram’s comment warning.
 * The blocked word is not repeated.
 */
export const BLOCKED_LANGUAGE_NOTE =
  "That language isn’t allowed. I removed it. Change the text to continue.";

type Hobby = {
  name: string;
  years: number | null;
  negative: boolean;
};

const NEGATIVE =
  /\b(?:hate|hates|hated|dislike|disliked|don't like|dont like|do not like|can't stand|cannot stand|not into)\b/i;

function splitHobbyParts(text: string): string[] {
  return text
    .split(/\s*(?:\.(?!\d)|;|\balso\b|\band\b)\s*/i)
    .flatMap((part) => part.split(/,\s+(?!\s*for\b)/i))
    .map((part) => part.trim())
    .filter(Boolean);
}

function hobbyName(chunk: string): string {
  return chunk
    .replace(/\b(?:for\s+)?(\d+)\s*(?:\+\s*)?(?:years?|yrs?)\b/gi, " ")
    .replace(NEGATIVE, " ")
    .replace(/^(?:(?:i(?:\s*am|'m|’m|\s*have|'ve|’ve)?|also|and)\s+)+/i, "")
    .replace(/^(?:really\s+|just\s+|into\s+)*(?:like|love|hate|enjoy|play(?:ing|ed)?|into)\s+/i, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.-]+|[\s,.-]+$/g, "")
    .trim();
}

/** The hobbies they actually named, including a dislike and any years they attached. */
export function readHobbies(input: string): Hobby[] {
  const text = input.trim().replace(/\s+/g, " ");
  if (!text || hasBlockedLanguage(text)) return [];
  const hobbies: Hobby[] = [];
  for (const chunk of splitHobbyParts(text)) {
    const yearsMatch = chunk.match(/\b(\d+)\s*(?:\+\s*)?(?:years?|yrs?)\b/i);
    const years = yearsMatch ? Number(yearsMatch[1]) : null;
    const name = hobbyName(chunk);
    if (name.replace(/[^a-z]/gi, "").length < 3) continue;
    hobbies.push({
      name,
      years: years != null && years >= 1 && years <= 80 ? years : null,
      negative: NEGATIVE.test(chunk),
    });
  }
  return hobbies;
}

function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function hobbyBit(hobby: Hobby): string {
  const name = cap(hobby.name);
  if (hobby.negative) return `${name} — you don’t like that`;
  if (hobby.years) {
    const unit = hobby.years === 1 ? "year" : "years";
    return `${name} for ${hobby.years} ${unit}`;
  }
  return name;
}

/**
 * One line built from the hobbies they wrote.
 * A dislike stays a dislike. Two hobbies both stay.
 */
export function hobbySentence(input: string): string {
  const hobbies = readHobbies(input);
  if (!hobbies.length) return "";
  if (hobbies.length === 1 && hobbies[0].negative) {
    return `You don’t like ${hobbies[0].name}.`;
  }
  const bits = hobbies.map(hobbyBit);
  if (bits.length === 1) return `${bits[0]}.`;
  const last = bits.pop() ?? "";
  const tail = last.charAt(0).toLowerCase() + last.slice(1);
  return `${bits.join(", ")}, and ${tail}.`;
}

/** One short line once the answer is long enough to be a real hobby, not a first syllable. */
export function practiceLine(input: string): string | null {
  const text = input.trim();
  if (text.length < 12 || hasBlockedLanguage(text)) return null;
  return hobbySentence(text) || null;
}

