"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { ClipCard } from "./ClipCard";
import { FilterSidebar } from "./FilterSidebar";
import { SortDropdown } from "./SortDropdown";
import { ActiveFilterChips } from "./ActiveFilterChips";
import {
  applyFilters,
  buildFilterOptions,
  emptyFilters,
  type FilterState,
} from "@/lib/filters";
import type { BriExample } from "@/lib/types";

export function LibraryGrid({ examples }: { examples: BriExample[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const urlStatesKey = searchParams.getAll("state").join("|");

  const [filters, setFilters] = useState<FilterState>(() => ({
    ...emptyFilters(),
    search: urlQuery,
    states: new Set(searchParams.getAll("state")),
  }));

  // Keep filter state in sync when the URL query changes (hero / nav search)
  useEffect(() => {
    setFilters((prev) =>
      prev.search === urlQuery ? prev : { ...prev, search: urlQuery },
    );
  }, [urlQuery]);

  // Keep filter state in sync when ?state= changes (map pin clicks)
  useEffect(() => {
    const urlStates = urlStatesKey ? urlStatesKey.split("|") : [];
    setFilters((prev) => {
      const cur = [...prev.states].sort().join("|");
      const next = [...urlStates].sort().join("|");
      return cur === next ? prev : { ...prev, states: new Set(urlStates) };
    });
  }, [urlStatesKey]);

  // When the sidebar (or chips) changes the states filter, mirror to the URL so
  // the map pins highlight in sync.
  const handleFiltersChange = useCallback(
    (next: FilterState) => {
      const curKey = [...filters.states].sort().join("|");
      const newKey = [...next.states].sort().join("|");
      if (curKey !== newKey) {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("state");
        next.states.forEach((s) => params.append("state", s));
        const qs = params.toString();
        router.replace(qs ? `/?${qs}` : "/", { scroll: false });
      }
      setFilters(next);
    },
    [filters.states, router, searchParams],
  );

  const options = useMemo(() => buildFilterOptions(examples), [examples]);

  const labels = useMemo(
    () => ({
      dimensions: new Map(options.dimensions.map((o) => [o.value, o.label])),
      categories: new Map(options.categories.map((o) => [o.value, o.label])),
      topics: new Map(options.topics.map((o) => [o.value, o.label])),
      states: new Map(options.states.map((o) => [o.value, o.label])),
      lengths: new Map(options.lengths.map((o) => [o.value, o.label])),
    }),
    [options],
  );

  const filtered = useMemo(
    () => applyFilters(examples, filters),
    [examples, filters],
  );

  return (
    <div id="library" className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-20 lg:self-start">
        <FilterSidebar
          filters={filters}
          onChange={handleFiltersChange}
          options={options}
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bri-line bg-white px-4 py-2">
          <div className="text-sm text-bri-muted">
            <span className="font-bold text-bri-ink">{filtered.length}</span>{" "}
            clip{filtered.length === 1 ? "" : "s"}
            {filters.search.trim() && (
              <>
                {" "}
                for{" "}
                <span className="font-semibold text-bri-ink">
                  “{filters.search.trim()}”
                </span>
              </>
            )}
          </div>
          <SortDropdown
            value={filters.sort}
            onChange={(s) => setFilters({ ...filters, sort: s })}
          />
        </div>

        <ActiveFilterChips
          filters={filters}
          onChange={handleFiltersChange}
          labels={labels}
        />

        {filtered.length === 0 ? (
          <div className="grid place-items-center rounded-xl border border-dashed border-bri-line bg-white py-16 text-center">
            <SearchX className="mb-3 h-8 w-8 text-bri-muted" />
            <p className="text-sm font-semibold text-bri-ink">
              No clips match those filters.
            </p>
            <p className="mt-1 max-w-sm text-xs text-bri-muted">
              Try removing a filter or clearing all to browse the full library.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => (
              <ClipCard key={c.id} clip={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
