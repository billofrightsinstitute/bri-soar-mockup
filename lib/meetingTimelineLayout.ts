import type { BriExample } from "./types";
import type { VirtueSpan } from "./analysis";

/** Normalize AI span times when model returns ms in *_sec fields (vs BRI clips in seconds). */
export function normalizeSpansForLayout(
  spans: VirtueSpan[],
  clipEndMax: number,
): VirtueSpan[] {
  return spans.map((s) => {
    if (s.source !== "ai") return s;
    const hi = Math.max(s.start_sec, s.end_sec);
    if (hi > 50_000 && clipEndMax < hi / 20) {
      return { ...s, start_sec: s.start_sec / 1000, end_sec: s.end_sec / 1000 };
    }
    return s;
  });
}

/** Full recording length in seconds for timeline + zoom math (clips ∪ spans). */
export function recordingDurationSec(
  clips: BriExample[],
  spans: VirtueSpan[],
): number {
  const clipEndMax = clips.length
    ? Math.max(...clips.map((c) => c.clip_end_sec), 1)
    : 1;
  const layout = normalizeSpansForLayout(spans, clipEndMax);
  const fromClips = clips.length
    ? Math.max(...clips.map((c) => c.clip_end_sec), 60)
    : 60;
  const fromSpans = layout.length
    ? Math.max(...layout.map((s) => s.end_sec))
    : 0;
  return Math.max(fromClips, fromSpans, 60);
}

/** Earliest clip / span start and latest end (normalized AI times), for framing the timeline. */
export function clipsAndAiTimeRange(
  clips: BriExample[],
  spans: VirtueSpan[],
): { start: number; end: number } | null {
  if (!clips.length) return null;
  const clipEndMax = Math.max(...clips.map((c) => c.clip_end_sec), 1);
  const layout = normalizeSpansForLayout(spans, clipEndMax);
  let start = Math.min(...clips.map((c) => c.clip_start_sec));
  let end = Math.max(...clips.map((c) => c.clip_end_sec));
  for (const s of layout) {
    start = Math.min(start, s.start_sec);
    end = Math.max(end, s.end_sec);
  }
  if (!(end > start)) return null;
  return { start, end };
}

/** Zoom (1–24) and pan (0–1) so the visible window covers `range` with padding inside `full` seconds. */
export function fitTimelineZoomPan(
  full: number,
  range: { start: number; end: number },
): { zoom: number; pan: number } {
  if (!(full > 0) || !(range.end > range.start)) {
    return { zoom: 1, pan: 0 };
  }
  const contentSpan = range.end - range.start;
  if (contentSpan >= full * 0.88) {
    return { zoom: 1, pan: 0 };
  }
  const pad = Math.min(180, Math.max(30, contentSpan * 0.12));
  const targetStart = Math.max(0, range.start - pad);
  const targetEnd = Math.min(full, range.end + pad);
  let visibleSec = Math.max(90, targetEnd - targetStart);
  visibleSec = Math.min(full, visibleSec);

  let zoom = full / visibleSec;
  zoom = Math.min(24, Math.max(1.05, zoom));

  const visibleAfter = full / zoom;
  const maxStart = Math.max(0, full - visibleAfter);
  const idealStart = Math.max(0, Math.min(maxStart, targetStart));
  const pan = maxStart > 1e-6 ? idealStart / maxStart : 0;
  return { zoom, pan };
}
