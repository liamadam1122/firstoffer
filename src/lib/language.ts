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

/** One line, and only when they actually name years of doing something. */
export function practiceLine(input: string): string | null {
  const text = input.trim();
  if (text.length < 12 || hasBlockedLanguage(text)) return null;
  const match = text.match(/\b(\d+)\s*(?:\+\s*)?(?:years?|yrs?)\b/i);
  if (!match) return null;
  const years = Number(match[1]);
  if (!Number.isFinite(years) || years < 2 || years > 80) return null;
  const rest = text.replace(match[0], "").replace(/[^a-z]/gi, "");
  if (rest.length < 4) return null;
  return "nice, that’s a lot of practice.";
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
