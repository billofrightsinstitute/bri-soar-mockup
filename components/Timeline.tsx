"use client";

import { useMemo } from "react";
import { Check, Plus } from "lucide-react";
import clsx from "@/lib/clsx";
import { civicVirtueExplanation, formatTime } from "@/lib/bri";
import { sameClipId } from "@/lib/clipIds";
import {
  normalizeSpansForLayout,
  recordingDurationSec,
} from "@/lib/meetingTimelineLayout";
import type { BriExample } from "@/lib/types";
import type { VirtueSpan } from "@/lib/analysis";

interface TimelineProps {
  clips: BriExample[];
  spans?: VirtueSpan[];
  activeId: number;
  onSelect: (clip: BriExample) => void;
  onPlaySpan?: (span: VirtueSpan) => void;
  /** When set, hovering a clip shows Add / Added for student assignment. */
  onAddClip?: (clipId: number) => void;
  addedClipIds?: ReadonlySet<number>;
  /**
   * Horizontal magnification: 1 = entire recording fits the bar; larger values
   * show a shorter time window (markers spread apart). Pair with `pan`.
   */
  zoom?: number;
  /** 0 = window starts at 0s; 1 = window shifted as far right as allowed. */
  pan?: number;
}

export function Timeline({
  clips,
  spans = [],
  activeId,
  onSelect,
  onPlaySpan,
  onAddClip,
  addedClipIds,
  zoom = 1,
  pan = 0,
}: TimelineProps) {
  const clipEndMax = useMemo(
    () => (clips.length ? Math.max(...clips.map((c) => c.clip_end_sec), 1) : 1),
    [clips],
  );

  const layoutSpans = useMemo(
    () => normalizeSpansForLayout(spans, clipEndMax),
    [spans, clipEndMax],
  );

  const max = useMemo(
    () => recordingDurationSec(clips, spans),
    [clips, spans],
  );

  const aiSpans = useMemo(
    () => layoutSpans.filter((s) => s.source === "ai"),
    [layoutSpans],
  );

  const zoomClamped = Math.max(1, Math.min(24, zoom));
  const panClamped = Math.max(0, Math.min(1, pan));

  const { viewStart, viewEnd, viewSpan } = useMemo(() => {
    const visibleSec = max / zoomClamped;
    const maxStart = Math.max(0, max - visibleSec);
    const vs = maxStart * panClamped;
    const ve = vs + Math.min(visibleSec, max);
    return { viewStart: vs, viewEnd: ve, viewSpan: ve - vs };
  }, [max, zoomClamped, panClamped]);

  const ticks = useMemo(() => {
    const span = viewSpan;
    if (span <= 0) return [0];
    const interval =
      span <= 90 ? 10 : span <= 300 ? 30 : span <= 900 ? 60 : span <= 3600 ? 300 : 600;
    const out: number[] = [];
    const t0 = Math.floor(viewStart / interval) * interval;
    for (let t = t0; t <= viewEnd + 0.001; t += interval) {
      if (t >= viewStart - 0.001) out.push(t);
    }
    if (out.length === 0) out.push(viewStart);
    return out;
  }, [viewStart, viewEnd, viewSpan]);

  /** Map absolute seconds to % along the visible window (may be <0 or >100). */
  const pos = (sec: number) => {
    if (viewSpan <= 0) return 0;
    return ((sec - viewStart) / viewSpan) * 100;
  };

  return (
    <div className="min-w-0 w-full space-y-1">
      {/* AI-aligned virtue spans (thin row above the main bands) */}
      {aiSpans.length > 0 && (
        <div className="relative h-3 w-full min-w-0 overflow-hidden rounded-md border border-bri-line/70 bg-bri-bg/60">
          {aiSpans.map((s) => {
            const left = pos(s.start_sec);
            const width = pos(s.end_sec) - left;
            const isVirtue = s.dimension === "civic_virtue";
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onPlaySpan?.(s)}
                title={`${s.label} · ${formatTime(s.start_sec)}–${formatTime(s.end_sec)}\n${s.reason}`}
                className={clsx(
                  "absolute top-0.5 bottom-0.5 rounded-[2px] border border-dashed transition hover:brightness-95",
                  isVirtue
                    ? "border-[#C8A24A]/70 bg-[#C8A24A]/30"
                    : "border-bri-cyan/70 bg-bri-cyan/25",
                )}
                style={{
                  left: `${left}%`,
                  width: `${Math.max(width, 0.35)}%`,
                }}
              />
            );
          })}
        </div>
      )}

      {/* Main BRI clip row — bracket lines at in/out; hover reveals Add */}
      <div className="relative h-14 w-full min-w-0 overflow-x-hidden overflow-y-visible rounded-md border border-bri-line bg-bri-bg">
        <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-bri-line" />

        {ticks.map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute top-0 h-full w-px bg-bri-line/80"
            style={{ left: `${pos(t)}%` }}
          />
        ))}

        {clips.map((c) => {
          const left = pos(c.clip_start_sec);
          const rawW = pos(c.clip_end_sec) - left;
          const width = Math.max(rawW, 0.35);
          const isActive = sameClipId(c.id, activeId);
          const isVirtue = c.bri_dimension === "civic_virtue";
          const added = addedClipIds?.has(Number(c.id)) ?? false;
          const virtueTip = isVirtue
            ? civicVirtueExplanation(c.bri_category_key)
            : undefined;
          const clipTitle = [
            `${c.bri_label} · ${formatTime(c.clip_start_sec)}–${formatTime(c.clip_end_sec)}`,
            virtueTip,
          ]
            .filter(Boolean)
            .join(" — ");
          const lineClass = clsx(
            "pointer-events-none absolute top-1 bottom-1 w-px rounded-full shadow-sm",
            isActive
              ? "bg-bri-ink w-[2.5px]"
              : isVirtue
                ? "bg-[#9a7320]"
                : "bg-bri-blue/85",
          );
          const tintClass = clsx(
            "pointer-events-none absolute inset-x-0 top-2 bottom-2 rounded-sm transition",
            isVirtue
              ? "bg-[#C8A24A]/20 group-hover/clip:bg-[#C8A24A]/35"
              : "bg-bri-blue/15 group-hover/clip:bg-bri-blue/28",
            isActive && "ring-1 ring-bri-ink/40 ring-offset-0",
          );

          return (
            <div
              key={c.id}
              className="group/clip absolute inset-y-0 z-[5] overflow-visible transition hover:z-30"
              style={{ left: `${left}%`, width: `${width}%` }}
            >
              <button
                type="button"
                onClick={() => onSelect(c)}
                aria-label={`Select clip: ${c.bri_label} ${formatTime(c.clip_start_sec)} to ${formatTime(c.clip_end_sec)}`}
                title={clipTitle}
                className="absolute inset-0 z-0 cursor-pointer rounded-sm border border-transparent bg-transparent transition hover:bg-bri-ink/[0.04]"
              />

              <span className={clsx(lineClass, "left-0")} aria-hidden />
              <span className={clsx(lineClass, "right-0")} aria-hidden />
              <span className={tintClass} aria-hidden />

              {onAddClip ? (
                <div className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 justify-center px-0.5 opacity-0 transition duration-150 group-hover/clip:pointer-events-auto group-hover/clip:opacity-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddClip(c.id);
                    }}
                    aria-label={
                      added
                        ? `Remove ${c.bri_label} from assignment`
                        : `Add ${c.bri_label} to assignment`
                    }
                    className="pointer-events-auto inline-flex items-center gap-0.5 rounded-md border border-bri-line bg-white px-1.5 py-0.5 text-[10px] font-semibold text-bri-ink shadow-md hover:bg-bri-bg"
                  >
                    {added ? (
                      <>
                        <Check className="h-3 w-3 text-bri-teal" /> Added
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" /> Add
                      </>
                    )}
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="relative h-4 w-full min-w-0 overflow-hidden text-[10px] text-bri-muted">
        {ticks.map((t) => (
          <span
            key={t}
            className="absolute -translate-x-1/2 tabular-nums"
            style={{ left: `${pos(t)}%` }}
          >
            {formatTime(t)}
          </span>
        ))}
      </div>
    </div>
  );
}
