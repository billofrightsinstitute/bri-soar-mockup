"use client";

import { useState } from "react";
import { Check, ChevronDown, Filter, X } from "lucide-react";
import clsx from "@/lib/clsx";
import {
  activeFilterCount,
  emptyFilters,
  type FilterState,
} from "@/lib/filters";
import type { BriDimension } from "@/lib/types";

interface OptionItem {
  value: string;
  label: string;
  count: number;
}

interface Props {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  options: {
    dimensions: OptionItem[];
    categories: (OptionItem & { dimension: BriDimension })[];
    topics: OptionItem[];
    states: OptionItem[];
    lengths: OptionItem[];
  };
}

export function FilterSidebar({ filters, onChange, options }: Props) {
  const count = activeFilterCount(filters);

  // Restrict the virtue/principle list to whatever dimension is currently selected
  const categoryOpts =
    filters.dimensions.size === 0
      ? options.categories
      : options.categories.filter((c) => filters.dimensions.has(c.dimension));

  const toggle = <K extends keyof FilterState>(
    key: K,
    value: string,
    current: Set<string>,
  ) => {
    const next = new Set(current);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange({ ...filters, [key]: next });
  };

  return (
    <aside className="space-y-4 rounded-xl border border-bri-line bg-white p-4">
      <header className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
          <Filter className="h-3.5 w-3.5" /> Filters
        </span>
        {count > 0 && (
          <button
            type="button"
            onClick={() => onChange(emptyFilters())}
            className="inline-flex items-center gap-1 rounded-full border border-bri-line bg-white px-2 py-0.5 text-[11px] font-medium text-bri-muted hover:text-bri-ink"
          >
            <X className="h-3 w-3" /> Clear ({count})
          </button>
        )}
      </header>

      <FilterGroup
        title="State"
        options={options.states}
        selected={filters.states}
        onToggle={(v) => toggle("states", v, filters.states)}
        maxHeight={260}
      />
      <FilterGroup
        title="Virtue / Principle"
        options={categoryOpts}
        selected={filters.categories}
        onToggle={(v) => toggle("categories", v, filters.categories)}
        maxHeight={320}
      />
      <FilterGroup
        title="Topic"
        options={options.topics}
        selected={filters.topics}
        onToggle={(v) => toggle("topics", v, filters.topics)}
        maxHeight={260}
        collapsible
      />
    </aside>
  );
}

function FilterGroup({
  title,
  options,
  selected,
  onToggle,
  maxHeight,
  collapsible = false,
}: {
  title: string;
  options: OptionItem[];
  selected: Set<string>;
  onToggle: (value: string) => void;
  maxHeight?: number;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(true);
  const isOpen = !collapsible || open;

  return (
    <section className="border-t border-bri-line pt-3 first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={() => collapsible && setOpen((v) => !v)}
        className={clsx(
          "flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-bri-ink",
          collapsible ? "cursor-pointer" : "cursor-default",
        )}
      >
        <span>{title}</span>
        {collapsible && (
          <ChevronDown
            className={clsx(
              "h-3.5 w-3.5 text-bri-muted transition",
              !open && "-rotate-90",
            )}
          />
        )}
      </button>

      {isOpen && (
        <ul
          className={clsx(
            "mt-2 space-y-0.5 overflow-y-auto pr-1",
            maxHeight ? "" : "",
          )}
          style={maxHeight ? { maxHeight } : undefined}
        >
          {options.length === 0 && (
            <li className="px-1 py-1 text-xs text-bri-muted">No options</li>
          )}
          {options.map((opt) => {
            const checked = selected.has(opt.value);
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  onClick={() => onToggle(opt.value)}
                  className={clsx(
                    "flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm transition",
                    checked
                      ? "bg-bri-blueSoft/60 text-bri-ink"
                      : "text-bri-ink hover:bg-bri-bg",
                  )}
                >
                  <span
                    className={clsx(
                      "grid h-4 w-4 shrink-0 place-items-center rounded border",
                      checked
                        ? "border-bri-ink bg-bri-ink text-white"
                        : "border-bri-line bg-white",
                    )}
                  >
                    {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span className="flex-1 truncate">{opt.label}</span>
                  <span className="text-[11px] tabular-nums text-bri-muted">
                    {opt.count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
