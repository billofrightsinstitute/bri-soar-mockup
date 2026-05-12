import type { BriExample } from "./types";
import { PRINCIPLE_LABELS, VIRTUE_LABELS } from "./bri";

export interface LandingVirtuePill {
  key: string;
  label: string;
  /** This clip’s BRI tag — emphasized on the card. */
  primary: boolean;
}

function shortLabel(label: string, max = 24): string {
  if (label.length <= max) return label;
  return `${label.slice(0, max - 1)}…`;
}

/** Three distinct keys including `primaryKey` first; rest from `pool` (excluding primary), stable via `seed`. */
function threeKeysWithPrimary(
  primaryKey: string,
  pool: readonly string[],
  seed: number,
): string[] {
  const out: string[] = [primaryKey];
  const rest = pool.filter((k) => k !== primaryKey);
  if (rest.length === 0) {
    return [primaryKey, pool[0] ?? primaryKey, pool[1 % Math.max(pool.length, 1)] ?? primaryKey].slice(0, 3);
  }
  let i = seed % rest.length;
  let guard = 0;
  while (out.length < 3 && guard < rest.length * 4) {
    const k = rest[i % rest.length];
    if (!out.includes(k)) out.push(k);
    i++;
    guard++;
  }
  while (out.length < 3) {
    out.push(rest[out.length % rest.length]);
  }
  return [...new Set(out)].slice(0, 3);
}

function twoExtrasFromPool(
  pool: readonly string[],
  seed: number,
  exclude: readonly string[],
): [string, string] {
  const rest = pool.filter((k) => !exclude.includes(k));
  if (rest.length === 0) return [pool[0], pool[1 % pool.length]];
  const a = rest[seed % rest.length];
  let j = 1;
  let b = rest[(seed + j) % rest.length];
  while (b === a && j < rest.length + 3) {
    j++;
    b = rest[(seed + j) % rest.length];
  }
  return [a, b];
}

/** Three civic-virtue or founding-principle labels for library cards; primary matches the clip. */
export function landingVirtuePills(clip: BriExample): LandingVirtuePill[] {
  const seed = Math.abs(clip.id);
  const primaryKey = clip.bri_category_key;

  if (clip.bri_dimension === "founding_principle") {
    const pool = Object.keys(PRINCIPLE_LABELS);
    if (pool.includes(primaryKey)) {
      const keys = threeKeysWithPrimary(primaryKey, pool, seed);
      return keys.map((key) => ({
        key,
        label: shortLabel(PRINCIPLE_LABELS[key] ?? key),
        primary: key === primaryKey,
      }));
    }
    const [e1, e2] = twoExtrasFromPool(pool, seed, [primaryKey]);
    return [
      { key: primaryKey, label: shortLabel(clip.bri_label), primary: true },
      { key: e1, label: shortLabel(PRINCIPLE_LABELS[e1] ?? e1), primary: false },
      { key: e2, label: shortLabel(PRINCIPLE_LABELS[e2] ?? e2), primary: false },
    ];
  }

  const pool = Object.keys(VIRTUE_LABELS);
  if (pool.includes(primaryKey)) {
    const keys = threeKeysWithPrimary(primaryKey, pool, seed);
    return keys.map((key) => ({
      key,
      label: VIRTUE_LABELS[key] ?? clip.bri_label,
      primary: key === primaryKey,
    }));
  }
  const [e1, e2] = twoExtrasFromPool(pool, seed, [primaryKey]);
  return [
    { key: primaryKey, label: clip.bri_label, primary: true },
    { key: e1, label: VIRTUE_LABELS[e1] ?? e1, primary: false },
    { key: e2, label: VIRTUE_LABELS[e2] ?? e2, primary: false },
  ];
}
