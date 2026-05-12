"use client";

import clsx from "@/lib/clsx";
import { clipYoutubeSource, civicVirtueExplanation, formatDuration, youtubeThumb } from "@/lib/bri";
import { sameClipId } from "@/lib/clipIds";
import type { MeetingSegmentGroup } from "@/lib/meetingClips";
import type { BriExample } from "@/lib/types";

export function ClipThumb({
  segment,
  displayIndex,
  activeClipId,
  selectedAiSpanId,
  onSelectPrimary,
  onSelectBriClip,
}: {
  segment: MeetingSegmentGroup;
  displayIndex: number;
  activeClipId: number;
  selectedAiSpanId: string | null;
  onSelectPrimary: () => void;
  onSelectBriClip: (clip: BriExample) => void;
}) {
  const anchor = segment.briClips[0];
  const isSegmentActive =
    segment.briClips.some((c) => sameClipId(c.id, activeClipId)) &&
    selectedAiSpanId === null;

  return (
    <div
      className={clsx(
        "group relative flex w-[7.25rem] shrink-0 flex-col gap-1 text-left transition",
        isSegmentActive ? "scale-[1.02]" : "opacity-95 hover:opacity-100",
      )}
      data-clip-ids={segment.briClips.map((c) => c.id).join(",")}
    >
      <button
        type="button"
        onClick={onSelectPrimary}
        className="relative block w-full text-left"
        aria-label={`Play clip ${displayIndex}`}
      >
        <div
          className={clsx(
            "relative aspect-square overflow-hidden rounded-lg border-2 bg-slate-200",
            isSegmentActive
              ? "border-bri-ink shadow-cardHover"
              : "border-transparent shadow-card",
          )}
        >
          <img
            src={youtubeThumb(clipYoutubeSource(anchor))}
            alt={anchor.bri_label}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />

          <div className="absolute left-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-[10px] font-bold text-bri-ink">
            {displayIndex}
          </div>

          <div className="absolute right-1.5 top-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            {formatDuration(anchor.clip_duration_sec)}
          </div>
        </div>
      </button>

      <div className="flex flex-wrap justify-center gap-0.5 px-0.5">
        {segment.briClips.map((c) => {
          const isVirtue = c.bri_dimension === "civic_virtue";
          const isBriBadgeActive =
            sameClipId(c.id, activeClipId) && selectedAiSpanId === null;
          const virtueExpl = isVirtue
            ? civicVirtueExplanation(c.bri_category_key)
            : undefined;
          return (
            <button
              key={c.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectBriClip(c);
              }}
              title={
                virtueExpl
                  ? `${c.bri_label} — ${virtueExpl} Tap to show this moment.`
                  : `${c.bri_label} — tap to show this angle`
              }
              className={clsx(
                "max-w-full truncate rounded px-1 py-0.5 text-[8px] font-bold uppercase leading-tight tracking-wide ring-1 transition",
                isVirtue
                  ? "bg-bri-gold/95 text-white ring-bri-gold/40 hover:bg-bri-gold"
                  : "bg-bri-blue text-white ring-bri-blue/40 hover:bg-bri-blue/90",
                isBriBadgeActive
                  ? "ring-2 ring-bri-ink ring-offset-1"
                  : "opacity-90 hover:opacity-100",
              )}
            >
              {c.bri_label}
            </button>
          );
        })}
      </div>

      <div
        className={clsx(
          "h-0.5 rounded-full transition",
          isSegmentActive ? "bg-bri-ink" : "bg-transparent",
        )}
      />
    </div>
  );
}
