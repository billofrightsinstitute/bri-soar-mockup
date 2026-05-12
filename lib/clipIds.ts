/** Compare clip ids from API/state where types may not always be normalized. */
export function sameClipId(a: unknown, b: unknown): boolean {
  if (a == null || b == null) return false;
  return Number(a) === Number(b);
}
