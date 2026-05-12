"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import clsx from "@/lib/clsx";
import { BRI_GOPO_UNITS, type BriGopoUnitId } from "@/lib/gopoUnits";

export function PairBriLessonModal({
  open,
  onClose,
  onSelectUnit,
  currentUnitId,
}: {
  open: boolean;
  onClose: () => void;
  onSelectUnit: (id: BriGopoUnitId) => void;
  currentUnitId: BriGopoUnitId | null;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
        aria-label="Close unit picker"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pair-bri-lesson-title"
        className="relative z-[101] w-full max-w-3xl rounded-xl border border-bri-line bg-white p-5 shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="pair-bri-lesson-title"
              className="text-lg font-bold tracking-tight text-bri-ink"
            >
              Pair with BRI lesson
            </h2>
            <p className="mt-1 text-xs text-bri-muted">
              Choose a <span className="font-medium text-bri-ink/90">Government in Practice</span>{" "}
              (GoPo) unit to align this clip with classroom materials — mockup.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-bri-muted hover:bg-bri-bg hover:text-bri-ink"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="mt-5 flex flex-col gap-3">
          {BRI_GOPO_UNITS.map((unit) => {
            const selected = currentUnitId === unit.id;
            return (
              <li key={unit.id}>
                <button
                  type="button"
                  onClick={() => onSelectUnit(unit.id)}
                  aria-label={`Select ${unit.title}`}
                  className={clsx(
                    "flex w-full gap-3 overflow-hidden rounded-xl border p-3 text-left transition sm:gap-4 sm:p-4",
                    selected
                      ? "border-bri-blue bg-bri-blueSoft ring-2 ring-bri-blue/25"
                      : "border-bri-line bg-white hover:border-bri-blue/40 hover:shadow-card",
                  )}
                >
                  <div className="relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-lg bg-bri-bg sm:h-28 sm:w-28">
                    <img
                      src={unit.coverSrc}
                      alt=""
                      className="h-full w-full object-cover"
                      aria-hidden
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="text-sm font-semibold leading-snug text-bri-ink sm:text-base">
                      {unit.title}
                    </span>
                    <p className="text-[11px] font-medium tabular-nums text-bri-muted sm:text-xs">
                      {unit.statsSummary}
                    </p>
                    <p className="text-xs leading-snug text-bri-ink/85 sm:text-[13px] sm:leading-relaxed">
                      {unit.essentialQuestion}
                    </p>
                    <span className="mt-1 text-[11px] font-semibold text-bri-blue sm:mt-auto">
                      Select this unit →
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 text-center text-[10px] text-bri-muted">
          Mockup: selection is stored on this card only. A full build would open the
          matching BRI unit or lesson bank.
        </p>
      </div>
    </div>
  );
}
