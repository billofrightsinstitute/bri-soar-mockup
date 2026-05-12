"use client";

import { useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import clsx from "@/lib/clsx";
import { useClickOutside } from "@/lib/useClickOutside";

export interface FilterOptionItem {
  value: string;
  label: string;
  count: number;
}

interface FilterDropdownProps {
  label: string;
  options: FilterOptionItem[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  align?: "left" | "right";
}

export function FilterDropdown({
  label,
  options,
  selected,
  onChange,
  align = "left",
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open);

  const count = selected.size;
  const toggle = (value: string) => {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition",
          count > 0
            ? "border-bri-ink bg-bri-ink text-white"
            : "border-bri-line bg-bri-bg text-bri-ink hover:bg-white",
        )}
      >
        <span>{label}</span>
        {count > 0 && (
          <span
            className={clsx(
              "ml-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold",
              count > 0 ? "bg-white text-bri-ink" : "bg-bri-line text-bri-muted",
            )}
          >
            {count}
          </span>
        )}
        <ChevronDown
          className={clsx("h-3 w-3 transition", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          className={clsx(
            "absolute z-30 mt-2 w-64 overflow-hidden rounded-xl border border-bri-line bg-white shadow-cardHover",
            align === "right" ? "right-0" : "left-0",
          )}
          role="menu"
        >
          <div className="flex items-center justify-between border-b border-bri-line px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
            <span>{label}</span>
            {count > 0 && (
              <button
                onClick={() => onChange(new Set())}
                className="inline-flex items-center gap-0.5 rounded px-1 text-bri-muted hover:text-bri-ink"
              >
                <X className="h-3 w-3" /> clear
              </button>
            )}
          </div>
          <ul className="max-h-72 overflow-y-auto py-1">
            {options.length === 0 && (
              <li className="px-3 py-2 text-xs text-bri-muted">No options</li>
            )}
            {options.map((opt) => {
              const checked = selected.has(opt.value);
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    onClick={() => toggle(opt.value)}
                    className={clsx(
                      "flex w-full items-center gap-2 px-3 py-1.5 text-sm text-left transition",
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
        </div>
      )}
    </div>
  );
}
