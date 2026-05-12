export type BriDimension = "civic_virtue" | "founding_principle";

export interface TranscriptLine {
  speaker: string;
  text: string;
}

export type BriResourceKind =
  | "lesson"
  | "article"
  | "video"
  | "primary_source"
  | "activity"
  | string;

export interface BriResourceRef {
  uri: string;
  title: string;
  kind: BriResourceKind;
}

export interface BriExample {
  id: number;
  media_id: string;
  bri_category_key: string;
  bri_dimension: BriDimension;
  bri_label: string;
  clip_start_sec: number;
  clip_end_sec: number;
  clip_duration_sec: number;
  seg_start: number;
  seg_end: number;
  description: string;
  evidence_quote: string;
  student_context: string;
  confidence: number;
  vice_observed: boolean;
  vice_note: string;
  safety_flags: string[];
  quality_pass: boolean;
  youtube_id: string;
  youtube_url: string;
  meeting_title: string;
  primary_topic: string;
  transcript: TranscriptLine[];
  spanish_transcript_url: string;
  english_ai_audio_url: string;
  spanish_ai_audio_url: string;
  bri_resource_refs?: BriResourceRef[];
}

export interface BriStats {
  total: number;
  total_examples: number;
  with_examples: number;
  flagged_count: number;
  total_cost: number;
  approved_clips: number;
  total_clips: number;
}

export interface BriExamplesResponse {
  exported_at: string;
  stats: BriStats;
  examples: BriExample[];
}
