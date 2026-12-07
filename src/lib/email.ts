/** Trim. A plus-address is a normal address. Whitespace alone is empty. */
export function tidyEmail(input: string): string {
  return input.trim();
}

export function isEmail(input: string): boolean {
  const value = tidyEmail(input);
  if (!value || /\s/.test(value)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
