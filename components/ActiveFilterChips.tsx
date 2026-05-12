"use client";

import { X } from "lucide-react";
import clsx from "@/lib/clsx";
import {
  activeFilterCount,
  type FilterState,
  type LengthBucket,
} from "@/lib/filters";
import type { BriDimension } from "@/lib/types";

interface Props {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  labels: {
    dimensions: Map<string, string>;
    categories: Map<string, string>;
    topics: Map<string, string>;
    states: Map<string, string>;
    lengths: Map<string, string>;
  };
}

export function ActiveFilterChips({ filters, onChange, labels }: Props) {
  if (activeFilterCount(filters) === 0) return null;

  const remove = <K extends keyof FilterState>(key: K, value: string) => {
    const cur = filters[key];
    if (cur instanceof Set) {
      const next = new Set(cur);
      next.delete(value);
      onChange({ ...filters, [key]: next });
    }
  };

  const items: { key: string; label: string; remove: () => void }[] = [];

  filters.dimensions.forEach((v) =>
    items.push({
      key: `d-${v}`,
      label: labels.dimensions.get(v) ?? v,
      remove: () => remove("dimensions", v as BriDimension),
    }),
  );
  filters.categories.forEach((v) =>
    items.push({
      key: `c-${v}`,
      label: labels.categories.get(v) ?? v,
      remove: () => remove("categories", v),
    }),
  );
  filters.topics.forEach((v) =>
    items.push({
      key: `t-${v}`,
      label: labels.topics.get(v) ?? v,
      remove: () => remove("topics", v),
    }),
  );
  filters.states.forEach((v) =>
    items.push({
      key: `s-${v}`,
      label: labels.states.get(v) ?? v,
      remove: () => remove("states", v),
    }),
  );
  filters.lengths.forEach((v) =>
    items.push({
      key: `l-${v}`,
      label: labels.lengths.get(v) ?? v,
      remove: () => remove("lengths", v as LengthBucket),
    }),
  );
  if (filters.search.trim())
    items.push({
      key: "search",
      label: `“${filters.search.trim()}”`,
      remove: () => onChange({ ...filters, search: "" }),
    });

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
        Active:
      </span>
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={it.remove}
          className={clsx(
            "inline-flex items-center gap-1 rounded-full border border-bri-line bg-bri-blueSoft/60 px-2 py-0.5 text-xs font-medium text-bri-blue",
            "hover:bg-bri-blueSoft",
          )}
        >
          {it.label}
          <X className="h-3 w-3 opacity-70" />
        </button>
      ))}
    </div>
  );
}
