import type { BriExample, BriDimension } from "./types";
import {
  PRINCIPLE_LABELS,
  VIRTUE_LABELS,
  clipLocation,
  lengthBucket,
  topicLabel,
} from "./bri";

export type LengthBucket = "Quick" | "Standard" | "Extended";

export type SortKey =
  | "newest"
  | "confidence"
  | "duration_asc"
  | "duration_desc";

export interface FilterState {
  dimensions: Set<BriDimension>;
  categories: Set<string>;
  topics: Set<string>;
  states: Set<string>;
  lengths: Set<LengthBucket>;
  search: string;
  sort: SortKey;
}

export function emptyFilters(): FilterState {
  return {
    dimensions: new Set(),
    categories: new Set(),
    topics: new Set(),
    states: new Set(),
    lengths: new Set(),
    search: "",
    sort: "newest",
  };
}

export function activeFilterCount(f: FilterState): number {
  let n = 0;
  n += f.dimensions.size;
  n += f.categories.size;
  n += f.topics.size;
  n += f.states.size;
  n += f.lengths.size;
  if (f.search.trim().length > 0) n += 1;
  return n;
}

export function hasActiveFilters(f: FilterState): boolean {
  return activeFilterCount(f) > 0;
}

export function applyFilters(
  examples: BriExample[],
  f: FilterState,
): BriExample[] {
  const q = f.search.trim().toLowerCase();
  const filtered = examples.filter((e) => {
    if (f.dimensions.size > 0 && !f.dimensions.has(e.bri_dimension))
      return false;
    if (f.categories.size > 0 && !f.categories.has(e.bri_category_key))
      return false;
    if (f.topics.size > 0 && !f.topics.has(e.primary_topic || "general"))
      return false;
    if (f.states.size > 0 && !f.states.has(clipLocation(e).state))
      return false;
    if (f.lengths.size > 0 && !f.lengths.has(lengthBucket(e.clip_duration_sec)))
      return false;
    if (q) {
      const hay = [
        e.bri_label,
        e.meeting_title,
        e.description,
        e.evidence_quote,
        e.primary_topic,
        e.student_context,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (f.sort) {
      case "confidence":
        return b.confidence - a.confidence;
      case "duration_asc":
        return a.clip_duration_sec - b.clip_duration_sec;
      case "duration_desc":
        return b.clip_duration_sec - a.clip_duration_sec;
      case "newest":
      default:
        return b.id - a.id;
    }
  });
}

export interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export function buildFilterOptions(examples: BriExample[]) {
  const dimensions = new Map<string, number>();
  const categories = new Map<string, { label: string; count: number; dimension: BriDimension }>();
  const topics = new Map<string, number>();
  const states = new Map<string, number>();
  const lengths = new Map<LengthBucket, number>();

  for (const e of examples) {
    dimensions.set(e.bri_dimension, (dimensions.get(e.bri_dimension) ?? 0) + 1);

    const label =
      e.bri_dimension === "civic_virtue"
        ? (VIRTUE_LABELS[e.bri_category_key] ?? e.bri_label)
        : (PRINCIPLE_LABELS[e.bri_category_key] ?? e.bri_label);
    const cur = categories.get(e.bri_category_key);
    categories.set(e.bri_category_key, {
      label,
      count: (cur?.count ?? 0) + 1,
      dimension: e.bri_dimension,
    });

    const t = e.primary_topic || "general";
    topics.set(t, (topics.get(t) ?? 0) + 1);

    const s = clipLocation(e).state;
    states.set(s, (states.get(s) ?? 0) + 1);

    const lb = lengthBucket(e.clip_duration_sec);
    lengths.set(lb, (lengths.get(lb) ?? 0) + 1);
  }

  const sortByCount = (a: [string, number], b: [string, number]) =>
    b[1] - a[1] || a[0].localeCompare(b[0]);

  return {
    dimensions: [...dimensions.entries()]
      .sort(sortByCount)
      .map(([value, count]) => ({
        value,
        label: value === "civic_virtue" ? "Civic Virtue" : "Founding Principle",
        count,
      })) as FilterOption[],
    categories: [...categories.entries()]
      .sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label))
      .map(([value, info]) => ({
        value,
        label: info.label,
        count: info.count,
        dimension: info.dimension,
      })),
    topics: [...topics.entries()]
      .sort(sortByCount)
      .map(([value, count]) => ({
        value,
        label: topicLabel(value),
        count,
      })) as FilterOption[],
    states: [...states.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, label: value, count })) as FilterOption[],
    lengths: (["Quick", "Standard", "Extended"] as LengthBucket[]).map((b) => ({
      value: b,
      label:
        b === "Quick"
          ? "Quick (under 1 min)"
          : b === "Standard"
            ? "Standard (1–3 min)"
            : "Extended (3 min+)",
      count: lengths.get(b) ?? 0,
    })),
  };
}

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "confidence", label: "Highest confidence" },
  { value: "duration_asc", label: "Shortest first" },
  { value: "duration_desc", label: "Longest first" },
];
