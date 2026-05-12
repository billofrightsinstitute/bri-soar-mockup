"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, PanelRightClose, Search, Sparkles } from "lucide-react";
import clsx from "@/lib/clsx";
import { civicVirtueExplanation, formatTime } from "@/lib/bri";
import type { BriExample, TranscriptLine } from "@/lib/types";
import type { TranscriptChunk, VirtueSpan } from "@/lib/analysis";

interface TranscriptProps {
  clip: BriExample;
  allClips?: BriExample[];
  fullTranscript?: TranscriptChunk[];
  spans?: VirtueSpan[];
  loading?: boolean;
  onSeek?: (sec: number) => void;
  onClose?: () => void;
  /** Shorter max-height for use inside a collapsible on the meeting page. */
  embedded?: boolean;
}

export function Transcript({
  clip,
  allClips = [],
  fullTranscript,
  spans = [],
  loading = false,
  onSeek,
  onClose,
  embedded = false,
}: TranscriptProps) {
  const [q, setQ] = useState("");
  const [auto, setAuto] = useState(true);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  // Combine all evidence quotes we know about so we can highlight every one
  // — not just the current clip's — across the full transcript.
  const allQuotes = useMemo(() => {
    const set = new Set<string>();
    allClips.forEach((c) => {
      const q = c.evidence_quote?.trim();
      if (q) set.add(q.toLowerCase());
    });
    spans.forEach((s) => {
      const q = s.evidence_quote?.trim();
      if (q) set.add(q.toLowerCase());
    });
    return Array.from(set);
  }, [allClips, spans]);

  const currentEvidence = clip.evidence_quote?.trim().toLowerCase() ?? "";

  // Render Supadata transcript if available, otherwise fall back to the
  // per-clip transcript that ships in the BRI example payload.
  const hasFull = !!fullTranscript && fullTranscript.length > 0;

  useEffect(() => {
    if (auto && activeRef.current) {
      activeRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [clip.id, auto, hasFull]);

  return (
    <div
      className={clsx(
        "flex flex-col rounded-xl border border-bri-line bg-white",
        embedded ? "max-h-[min(52vh,26rem)]" : "h-full",
      )}
    >
      <div className="flex items-center justify-between border-b border-bri-line px-4 py-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">Transcript</h3>
          {loading && (
            <span className="inline-flex items-center gap-1 rounded-full bg-bri-bg px-2 py-0.5 text-[10px] font-medium text-bri-muted">
              <Loader2 className="h-3 w-3 animate-spin" />
              Fetching…
            </span>
          )}
          {hasFull && !loading && (
            <span className="inline-flex items-center gap-1 rounded-full bg-bri-blue/10 px-2 py-0.5 text-[10px] font-medium text-bri-blue">
              <Sparkles className="h-3 w-3" />
              Full meeting transcript
            </span>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-bri-muted hover:text-bri-ink"
            aria-label="Close transcript"
          >
            <PanelRightClose className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-3 border-b border-bri-line px-4 py-3">
        <div className="flex h-9 items-center gap-2 rounded-md border border-bri-line bg-bri-bg px-3">
          <Search className="h-3.5 w-3.5 text-bri-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search transcript…"
            className="w-full bg-transparent text-xs placeholder:text-bri-muted/80 focus:outline-none"
          />
        </div>
        <label className="flex select-none items-center gap-2 text-xs text-bri-ink">
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => setAuto(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-bri-line"
          />
          Auto-scroll to current clip
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm">
        {hasFull ? (
          <FullTranscriptView
            chunks={fullTranscript!}
            clip={clip}
            spans={spans}
            query={q}
            currentEvidence={currentEvidence}
            allQuotes={allQuotes}
            onSeek={onSeek}
            activeRef={activeRef}
          />
        ) : (
          <ClipTranscriptView
            lines={clip.transcript}
            clip={clip}
            query={q}
            currentEvidence={currentEvidence}
            allQuotes={allQuotes}
            activeRef={activeRef as unknown as React.MutableRefObject<HTMLButtonElement | null>}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Full Supadata-driven transcript view (chunks with timestamps)
// ──────────────────────────────────────────────────────────────────────────

interface FullViewProps {
  chunks: TranscriptChunk[];
  clip: BriExample;
  spans: VirtueSpan[];
  query: string;
  currentEvidence: string;
  allQuotes: string[];
  onSeek?: (sec: number) => void;
  activeRef: React.MutableRefObject<HTMLButtonElement | null>;
}

function FullTranscriptView({
  chunks,
  clip,
  spans,
  query,
  currentEvidence,
  allQuotes,
  onSeek,
  activeRef,
}: FullViewProps) {
  // Group adjacent chunks (~12s each) so each paragraph reads naturally.
  const groups = useMemo(() => groupChunks(chunks, 12_000), [chunks]);

  return (
    <div className="space-y-3">
      {groups.map((g, i) => {
        const inClip =
          g.end_sec >= clip.clip_start_sec && g.start_sec <= clip.clip_end_sec;
        const overlappingSpan = spans.find(
          (s) => g.end_sec >= s.start_sec && g.start_sec <= s.end_sec,
        );
        const isCurrent =
          currentEvidence.length > 0 &&
          g.text.toLowerCase().includes(currentEvidence);
        const matchesSearch =
          query.length > 0 && g.text.toLowerCase().includes(query.toLowerCase());

        return (
          <button
            key={i}
            ref={isCurrent ? activeRef : undefined}
            type="button"
            onClick={() => onSeek?.(g.start_sec)}
            className={clsx(
              "block w-full rounded-md px-2 py-1.5 text-left transition",
              "hover:bg-bri-bg/80",
              inClip ? "opacity-100" : "opacity-70",
              matchesSearch && "bg-yellow-100/70",
              isCurrent && "ring-2 ring-bri-gold/70 bg-bri-goldSoft/40",
            )}
          >
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-bri-muted">
              <span className="tabular-nums">{formatTime(g.start_sec)}</span>
              {overlappingSpan && (
                <span
                  className={clsx(
                    "rounded-full px-2 py-[1px] text-[9px] tracking-wider",
                    overlappingSpan.dimension === "civic_virtue"
                      ? "bg-[#C8A24A]/20 text-[#7a5a1a]"
                      : "bg-bri-cyan/20 text-bri-blue",
                  )}
                  title={
                    overlappingSpan.dimension === "civic_virtue"
                      ? [
                          civicVirtueExplanation(overlappingSpan.virtue),
                          overlappingSpan.reason,
                        ]
                          .filter(Boolean)
                          .join(" — ")
                      : overlappingSpan.reason
                  }
                >
                  {overlappingSpan.source === "ai" ? "AI · " : "BRI · "}
                  {overlappingSpan.label}
                </span>
              )}
            </div>
            <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-bri-ink/90">
              {highlight(g.text, query, currentEvidence, allQuotes)}
            </p>
          </button>
        );
      })}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Fallback: clip-only transcript view (when Supadata is unavailable)
// ──────────────────────────────────────────────────────────────────────────

interface ClipViewProps {
  lines: TranscriptLine[];
  clip: BriExample;
  query: string;
  currentEvidence: string;
  allQuotes: string[];
  activeRef: React.MutableRefObject<HTMLButtonElement | null>;
  loading: boolean;
}

function ClipTranscriptView({
  lines,
  clip,
  query,
  currentEvidence,
  allQuotes,
  activeRef,
  loading,
}: ClipViewProps) {
  const blocks = useMemo(() => groupBySpeaker(lines), [lines]);
  const inClipStart = clip.seg_start;
  const inClipEnd = clip.seg_end;

  if (lines.length === 0 && !loading) {
    return (
      <p className="text-xs text-bri-muted">No transcript available for this clip.</p>
    );
  }

  return (
    <div className="space-y-4">
      {blocks.map((b, i) => {
        const inClip =
          b.segIndexEnd >= inClipStart && b.segIndexStart <= inClipEnd;
        const matches =
          query.length > 0 && b.text.toLowerCase().includes(query.toLowerCase());
        const containsEvidence =
          currentEvidence.length > 0 &&
          b.text.toLowerCase().includes(currentEvidence);

        return (
          <button
            key={i}
            ref={containsEvidence ? activeRef : undefined}
            type="button"
            className={clsx(
              "block w-full rounded-md px-1 py-0.5 text-left transition",
              inClip ? "opacity-100" : "opacity-50",
              matches && "bg-yellow-100",
              containsEvidence && "ring-2 ring-bri-gold/70 bg-bri-goldSoft/40",
            )}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wide text-bri-muted">
              Speaker {b.speaker}
            </div>
            <p className="mt-0.5 whitespace-pre-wrap leading-relaxed text-bri-ink/90">
              {highlight(b.text, query, currentEvidence, allQuotes)}
            </p>
          </button>
        );
      })}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

interface SpeakerBlock {
  speaker: string;
  text: string;
  segIndexStart: number;
  segIndexEnd: number;
}

function groupBySpeaker(lines: TranscriptLine[]): SpeakerBlock[] {
  const out: SpeakerBlock[] = [];
  lines.forEach((l, i) => {
    const last = out[out.length - 1];
    if (last && last.speaker === l.speaker) {
      last.text += " " + l.text;
      last.segIndexEnd = i;
    } else {
      out.push({
        speaker: l.speaker,
        text: l.text,
        segIndexStart: i,
        segIndexEnd: i,
      });
    }
  });
  return out;
}

interface ChunkGroup {
  start_sec: number;
  end_sec: number;
  text: string;
}

function groupChunks(chunks: TranscriptChunk[], targetMs: number): ChunkGroup[] {
  const out: ChunkGroup[] = [];
  let buf: TranscriptChunk[] = [];
  let bufStart = 0;
  for (const c of chunks) {
    if (buf.length === 0) bufStart = c.offset;
    buf.push(c);
    const span = c.offset + c.duration - bufStart;
    if (span >= targetMs) {
      out.push({
        start_sec: bufStart / 1000,
        end_sec: (c.offset + c.duration) / 1000,
        text: buf.map((b) => b.text).join(" "),
      });
      buf = [];
    }
  }
  if (buf.length > 0) {
    const last = buf[buf.length - 1];
    out.push({
      start_sec: bufStart / 1000,
      end_sec: (last.offset + last.duration) / 1000,
      text: buf.map((b) => b.text).join(" "),
    });
  }
  return out;
}

function highlight(
  text: string,
  q: string,
  currentEvidence: string,
  allQuotes: string[],
): React.ReactNode {
  const patterns: string[] = [];
  // Order matters: current evidence first, then other quotes, then search.
  if (currentEvidence) patterns.push(escapeRegExp(currentEvidence));
  for (const quote of allQuotes) {
    if (quote && quote !== currentEvidence) patterns.push(escapeRegExp(quote));
  }
  if (q && q.length > 1) patterns.push(escapeRegExp(q));
  if (patterns.length === 0) return text;

  const re = new RegExp(`(${patterns.join("|")})`, "ig");
  const parts = text.split(re);
  return parts.map((p, i) => {
    if (!p) return null;
    const lower = p.toLowerCase();
    if (currentEvidence && lower === currentEvidence) {
      return (
        <mark
          key={i}
          className="rounded bg-bri-gold/70 px-0.5 font-medium text-bri-ink"
        >
          {p}
        </mark>
      );
    }
    if (allQuotes.includes(lower)) {
      return (
        <mark
          key={i}
          className="rounded bg-bri-goldSoft/60 px-0.5 text-bri-ink"
        >
          {p}
        </mark>
      );
    }
    if (q && lower === q.toLowerCase()) {
      return (
        <mark key={i} className="rounded bg-yellow-200 px-0.5">
          {p}
        </mark>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
