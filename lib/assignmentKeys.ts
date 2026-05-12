/** BRI clip row in the assignment list (no AI span). */
export function briAssignmentKey(clipId: number): string {
  return `bri:${Number(clipId)}`;
}

/** AI-aligned virtue moment (unique per span id). */
export function aiAssignmentKey(spanId: string): string {
  return `ai:${spanId}`;
}

export function parseBriAssignmentKey(key: string): number | null {
  if (!key.startsWith("bri:")) return null;
  const n = Number(key.slice(4));
  return Number.isFinite(n) ? n : null;
}

export function parseAiAssignmentKey(key: string): string | null {
  if (!key.startsWith("ai:")) return null;
  return key.slice(3) || null;
}

/** BRI lesson/article/etc. linked from clip metadata (keyed by `uri`). */
export function resourceAssignmentKey(uri: string): string {
  return `res:${encodeURIComponent(uri)}`;
}

export function parseResourceAssignmentKey(key: string): string | null {
  if (!key.startsWith("res:")) return null;
  try {
    const decoded = decodeURIComponent(key.slice(4));
    return decoded || null;
  } catch {
    return null;
  }
}
