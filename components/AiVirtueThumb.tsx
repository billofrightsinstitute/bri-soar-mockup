"use client";

import clsx from "@/lib/clsx";
import { clipYoutubeSource, civicVirtueExplanation, formatDuration, youtubeThumb } from "@/lib/bri";
import type { BriExample } from "@/lib/types";
import type { VirtueSpan } from "@/lib/analysis";

export function AiVirtueThumb({
  span,
  displayIndex,
  anchorClip,
  selectedAiSpanId,
  onSelect,
}: {
  span: VirtueSpan;
  displayIndex: number;
  anchorClip: BriExample;
  selectedAiSpanId: string | null;
  onSelect: () => void;
}) {
  const raw = clipYoutubeSource(anchorClip);
  const durSec = Math.max(1, span.end_sec - span.start_sec);
  const isActive = selectedAiSpanId === span.id;
  const virtueExpl =
    span.dimension === "civic_virtue"
      ? civicVirtueExplanation(span.virtue)
      : undefined;
  const badgeTitle = virtueExpl
    ? `${span.label}: ${virtueExpl}`
    : span.reason;

  return (
    <div
      className={clsx(
        "group relative flex w-[7.25rem] shrink-0 flex-col gap-1 text-left transition",
        isActive ? "scale-[1.02]" : "opacity-95 hover:opacity-100",
      )}
      data-ai-span-id={span.id}
    >
      <button
        type="button"
        onClick={onSelect}
        className="relative block w-full text-left"
        aria-label={`AI virtue moment: ${span.label}`}
      >
        <div
          className={clsx(
            "relative aspect-square overflow-hidden rounded-lg border-2 bg-slate-200 ring-1 ring-offset-0 transition",
            isActive
              ? "border-bri-orange shadow-cardHover ring-bri-orange/50"
              : "border-bri-orange/40 shadow-card ring-transparent",
          )}
        >
          <img
            src={youtubeThumb(raw)}
            alt={span.label}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />

          <div className="absolute left-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-bri-orange text-[10px] font-bold text-white">
            {displayIndex}
          </div>

          <div className="absolute right-1.5 top-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            {formatDuration(durSec)}
          </div>

          <div className="absolute bottom-1.5 left-1.5 rounded bg-bri-orange/90 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white">
            AI
          </div>
        </div>
      </button>

      <div className="flex flex-wrap justify-center px-0.5">
        <span
          className={clsx(
            "max-w-full truncate rounded border border-dashed border-bri-orange/70 bg-bri-orange/20 px-1 py-0.5 text-[8px] font-bold uppercase leading-tight tracking-wide text-bri-orange",
            isActive && "ring-2 ring-bri-ink ring-offset-1",
          )}
          title={badgeTitle}
        >
          {span.label}
        </span>
      </div>

      <div
        className={clsx(
          "h-0.5 rounded-full transition",
          isActive ? "bg-bri-orange" : "bg-transparent",
        )}
      />
    </div>
  );
}
