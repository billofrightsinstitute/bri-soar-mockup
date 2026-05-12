"use client";

import { useState } from "react";
import { ArrowUpDown, ChevronDown } from "lucide-react";
import clsx from "@/lib/clsx";
import { useClickOutside } from "@/lib/useClickOutside";
import { SORT_OPTIONS, type SortKey } from "@/lib/filters";

export function SortDropdown({
  value,
  onChange,
}: {
  value: SortKey;
  onChange: (next: SortKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open);
  const current = SORT_OPTIONS.find((o) => o.value === value) ?? SORT_OPTIONS[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-full border border-bri-line bg-white px-3 py-1 text-xs font-medium text-bri-ink hover:bg-bri-bg"
      >
        <ArrowUpDown className="h-3 w-3" />
        <span className="text-bri-muted">Sort:</span>
        <span className="font-semibold">{current.label}</span>
        <ChevronDown className={clsx("h-3 w-3 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-bri-line bg-white shadow-cardHover">
          <ul className="py-1">
            {SORT_OPTIONS.map((o) => (
              <li key={o.value}>
                <button
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={clsx(
                    "flex w-full items-center justify-between gap-2 px-3 py-1.5 text-sm",
                    o.value === value
                      ? "bg-bri-bg font-semibold text-bri-ink"
                      : "text-bri-ink hover:bg-bri-bg",
                  )}
                >
                  <span>{o.label}</span>
                  {o.value === value && (
                    <span className="h-1.5 w-1.5 rounded-full bg-bri-ink" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
