import type { BriExample } from "@/lib/types";
import type { VirtueSpan } from "@/lib/analysis";

/** Seconds tolerance when matching BRI examples to the same video segment. */
const SEGMENT_TOL_SEC = 0.85;

export interface MeetingSegmentGroup {
  clip_start_sec: number;
  clip_end_sec: number;
  /** One or more BRI examples tagged on this same segment (e.g. multiple virtues). */
  briClips: BriExample[];
  /** Reserved; AI moments are shown as separate strip cards, not nested here. */
  aiVirtues: VirtueSpan[];
}

export function overlapSec(
  a0: number,
  a1: number,
  b0: number,
  b1: number,
): number {
  return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
}

function groupBriBySameSegment(sorted: BriExample[]): BriExample[][] {
  const groups: BriExample[][] = [];
  for (const c of sorted) {
    let placed = false;
    for (const g of groups) {
      const r = g[0];
      if (
        Math.abs(r.clip_start_sec - c.clip_start_sec) <= SEGMENT_TOL_SEC &&
        Math.abs(r.clip_end_sec - c.clip_end_sec) <= SEGMENT_TOL_SEC
      ) {
        g.push(c);
        placed = true;
        break;
      }
    }
    if (!placed) groups.push([c]);
  }
  for (const g of groups) {
    g.sort((a, b) => {
      const av = a.bri_dimension === "civic_virtue" ? 0 : 1;
      const bv = b.bri_dimension === "civic_virtue" ? 0 : 1;
      if (av !== bv) return av - bv;
      return a.bri_label.localeCompare(b.bri_label);
    });
  }
  return groups;
}

/** Group BRI examples that share the same in-out times. */
export function buildMeetingSegmentGroups(
  clips: BriExample[],
): MeetingSegmentGroup[] {
  const sorted = [...clips].sort((a, b) => a.clip_start_sec - b.clip_start_sec);
  const briGroups = groupBriBySameSegment(sorted);
  return briGroups.map((briClips) => ({
    clip_start_sec: briClips[0].clip_start_sec,
    clip_end_sec: briClips[0].clip_end_sec,
    briClips,
    aiVirtues: [],
  }));
}

export type MeetingStripItem =
  | { kind: "bri"; segment: MeetingSegmentGroup }
  | { kind: "ai"; span: VirtueSpan };

/**
 * Chronological strip: BRI segment cards + one card per AI civic-virtue span
 * (same moments as the dashed timeline row).
 */
export function buildMeetingStripItems(
  segmentGroups: MeetingSegmentGroup[],
  spans: VirtueSpan[] | undefined,
): MeetingStripItem[] {
  const civicAi = (spans ?? []).filter(
    (s) => s.source === "ai" && s.dimension === "civic_virtue",
  );
  const items: MeetingStripItem[] = [
    ...segmentGroups.map((segment) => ({ kind: "bri" as const, segment })),
    ...civicAi.map((span) => ({ kind: "ai" as const, span })),
  ];
  items.sort((a, b) => {
    const ta = a.kind === "bri" ? a.segment.clip_start_sec : a.span.start_sec;
    const tb = b.kind === "bri" ? b.segment.clip_start_sec : b.span.start_sec;
    return ta - tb;
  });
  return items;
}

/** Pick a BRI segment to anchor transcript/resources when an AI span is selected. */
export function findAnchorSegmentForAiSpan(
  segmentGroups: MeetingSegmentGroup[],
  span: VirtueSpan,
): MeetingSegmentGroup | null {
  if (segmentGroups.length === 0) return null;
  let best = segmentGroups[0]!;
  let bestOv = overlapSec(
    best.clip_start_sec,
    best.clip_end_sec,
    span.start_sec,
    span.end_sec,
  );
  for (let i = 1; i < segmentGroups.length; i++) {
    const seg = segmentGroups[i]!;
    const ov = overlapSec(
      seg.clip_start_sec,
      seg.clip_end_sec,
      span.start_sec,
      span.end_sec,
    );
    if (ov > bestOv) {
      bestOv = ov;
      best = seg;
    }
  }
  return best;
}
