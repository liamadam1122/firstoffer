/** Trim. A plus-address is a normal address. Whitespace alone is empty. */
export function tidyEmail(input: string): string {
  return input.trim();
}

/**
 * A usable inbox shape: local and domain labels of at least 2 chars,
 * and a TLD of at least 2 letters. Rejects `a@b.c` and similar stubs.
 */
export function isEmail(input: string): boolean {
  const value = tidyEmail(input);
  if (!value || /\s/.test(value)) return false;
  if (value.length > 120) return false;
  return /^[^\s@]{2,}@[^\s@.]{2,}(?:\.[^\s@.]{2,})*\.[a-zA-Z]{2,}$/.test(value);
}
