import type { BriDimension } from "./types";

export interface TranscriptChunk {
  text: string;
  /** Start time in milliseconds. */
  offset: number;
  /** Duration in milliseconds. */
  duration: number;
  lang: string;
}

export interface VirtueSpan {
  /** Stable id we generate ("ai-…" or "bri-<clip.id>"). */
  id: string;
  source: "bri" | "ai";
  start_sec: number;
  end_sec: number;
  virtue: string;
  label: string;
  dimension: BriDimension;
  reason: string;
  evidence_quote: string;
  /** Clip id this span comes from when source = "bri". */
  clip_id?: number;
}

export interface MeetingAnalysis {
  transcript: TranscriptChunk[];
  spans: VirtueSpan[];
  source: "live" | "cache" | "fallback";
  notes?: string;
}

export interface KnownClipInput {
  id: number;
  start_sec: number;
  end_sec: number;
  virtue: string;
  label: string;
  dimension: BriDimension;
  evidence_quote: string;
}
