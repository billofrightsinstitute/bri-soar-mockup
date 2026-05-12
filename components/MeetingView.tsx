"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  List as ListIcon,
  Loader2,
  ScrollText,
  Sliders,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Timeline } from "./Timeline";
import { ClipThumb } from "./ClipThumb";
import { AiVirtueThumb } from "./AiVirtueThumb";
import { Transcript } from "./Transcript";
import {
  CurrentClipCard,
  type ClipDisplayFacet,
  type StripPosition,
} from "./CurrentClipCard";
import { MeetingAssignmentPanel } from "./MeetingAssignmentPanel";
import { MeetingClipSlider } from "./MeetingClipSlider";
import { ShareLmsModal } from "./ShareLmsModal";
import clsx from "@/lib/clsx";
import { buildMeetingSegmentGroups, buildMeetingStripItems, findAnchorSegmentForAiSpan } from "@/lib/meetingClips";
import type { MeetingSegmentGroup } from "@/lib/meetingClips";
import { recordingDurationSec, clipsAndAiTimeRange, fitTimelineZoomPan } from "@/lib/meetingTimelineLayout";
import {
  clipLocationLabel,
  clipYoutubeSource,
  civicVirtueExplanation,
  formatTime,
  topicLabel,
  youtubeEmbedUrl,
} from "@/lib/bri";
import type { BriExample } from "@/lib/types";
import type { MeetingAnalysis, VirtueSpan } from "@/lib/analysis";
import { sameClipId } from "@/lib/clipIds";
import {
  aiAssignmentKey,
  briAssignmentKey,
  parseResourceAssignmentKey,
  resourceAssignmentKey,
} from "@/lib/assignmentKeys";
import { briResourceHref } from "@/lib/briResourceLinks";

interface Props {
  clips: BriExample[];
  initialClipId?: number;
}

export function MeetingView({ clips, initialClipId }: Props) {
  const sorted = useMemo(
    () => [...clips].sort((a, b) => a.clip_start_sec - b.clip_start_sec),
    [clips],
  );
  const initial = useMemo(() => {
    if (initialClipId != null) {
      const byUrl = sorted.find((c) => sameClipId(c.id, initialClipId));
      if (byUrl) return byUrl;
    }
    return sorted[0];
  }, [sorted, initialClipId]);

  const [activeId, setActiveId] = useState<number>(initial.id);
  const [playFrom, setPlayFrom] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<MeetingAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState<boolean>(true);
  const [momentView, setMomentView] = useState<"timeline" | "list">("timeline");
  const [selectedAiSpanId, setSelectedAiSpanId] = useState<string | null>(null);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [shareLmsOpen, setShareLmsOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [assignmentKeys, setAssignmentKeys] = useState<string[]>([]);
  const assignmentKeysSet = useMemo(() => new Set(assignmentKeys), [assignmentKeys]);
  const [tlZoom, setTlZoom] = useState(1);
  const [tlPan, setTlPan] = useState(0);
  const active = sorted.find((c) => sameClipId(c.id, activeId)) ?? sorted[0];

  /**
   * When the server passes a new `?clip=` (link navigation), align selection.
   * Do **not** depend on `sorted` / clip-list refetches (e.g. after AI analysis returns):
   * otherwise this effect re-runs, snaps `activeId` back to the old URL clip, and the
   * assignment button stays tied to that clip for every thumb you click.
   */
  useEffect(() => {
    if (initialClipId == null) return;
    const next = sorted.find((c) => sameClipId(c.id, initialClipId));
    if (!next) return;
    setActiveId(Number(next.id));
    setPlayFrom(null);
    setSelectedAiSpanId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only follow `initialClipId` prop changes, not clip array identity
  }, [initialClipId]);

  /** Keep share URL aligned with the selected clip (does not replace full Next navigation). */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const u = new URL(window.location.href);
    if (u.searchParams.get("clip") === String(activeId)) return;
    u.searchParams.set("clip", String(activeId));
    window.history.replaceState({}, "", `${u.pathname}${u.search}`);
  }, [activeId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setShareUrl(window.location.href);
  }, [activeId]);

  const openShareLmsModal = useCallback(() => {
    if (typeof window !== "undefined") setShareUrl(window.location.href);
    setShareLmsOpen(true);
  }, []);

  /** Stable identity for BRI clips in this meeting — avoids re-running analysis fetch when `sorted` is only a new array reference. */
  const clipsFingerprint = useMemo(
    () =>
      sorted
        .map((c) => `${Number(c.id)}:${c.clip_start_sec}:${c.clip_end_sec}`)
        .join("|"),
    [sorted],
  );

  const segmentGroups = useMemo(
    () => buildMeetingSegmentGroups(sorted),
    [sorted],
  );

  const stripItems = useMemo(
    () => buildMeetingStripItems(segmentGroups, analysis?.spans),
    [segmentGroups, analysis?.spans],
  );

  const stripPosition = useMemo((): StripPosition | null => {
    const total = stripItems.length;
    if (total === 0) return null;
    if (selectedAiSpanId) {
      const i = stripItems.findIndex(
        (it) => it.kind === "ai" && it.span.id === selectedAiSpanId,
      );
      if (i >= 0) return { current: i + 1, total };
    }
    const i = stripItems.findIndex(
      (it) =>
        it.kind === "bri" &&
        it.segment.briClips.some((c) => sameClipId(c.id, activeId)),
    );
    if (i >= 0) return { current: i + 1, total };
    return null;
  }, [stripItems, selectedAiSpanId, activeId]);

  const stripIndexForClip = useCallback(
    (clipId: number): number | null => {
      for (let i = 0; i < stripItems.length; i++) {
        const it = stripItems[i];
        if (it.kind === "bri" && it.segment.briClips.some((c) => sameClipId(c.id, clipId))) {
          return i + 1;
        }
      }
      return null;
    },
    [stripItems],
  );

  const stripIndexForAiSpan = useCallback(
    (spanId: string): number | null => {
      const i = stripItems.findIndex(
        (it) => it.kind === "ai" && it.span.id === spanId,
      );
      return i >= 0 ? i + 1 : null;
    },
    [stripItems],
  );

  const aiVirtueMomentCount = useMemo(
    () =>
      (analysis?.spans ?? []).filter(
        (s) => s.source === "ai" && s.dimension === "civic_virtue",
      ).length,
    [analysis?.spans],
  );

  const startSec = playFrom ?? active.clip_start_sec;
  const iframeKey = `${active.id}-${Math.floor(startSec)}`;
  const thumbStripRef = useRef<HTMLDivElement | null>(null);

  const youtubeSource = clipYoutubeSource(active);

  const recordingSec = useMemo(
    () => recordingDurationSec(sorted, analysis?.spans ?? []),
    [sorted, analysis?.spans],
  );

  const timelineFrameKeyRef = useRef<string>("");

  useEffect(() => {
    if (!youtubeSource || sorted.length === 0) return;

    const spansForRange = analysisLoading ? [] : (analysis?.spans ?? []);
    const full = recordingDurationSec(sorted, analysis?.spans ?? []);
    const range = clipsAndAiTimeRange(sorted, spansForRange);
    if (!range) {
      setTlZoom(1);
      setTlPan(0);
      timelineFrameKeyRef.current = "";
      return;
    }

    const frameKey = `${youtubeSource}|${Math.round(full)}|${range.start.toFixed(2)}-${range.end.toFixed(2)}|${analysisLoading ? "L" : "D"}`;
    if (timelineFrameKeyRef.current === frameKey) return;
    timelineFrameKeyRef.current = frameKey;

    const { zoom, pan } = fitTimelineZoomPan(full, range);
    setTlZoom(zoom);
    setTlPan(pan);
  }, [youtubeSource, sorted, analysis?.spans, analysisLoading]);

  // Fetch the full transcript + AI-aligned virtue spans for this meeting.
  useEffect(() => {
    if (!youtubeSource) {
      setAnalysisLoading(false);
      return;
    }
    let cancelled = false;
    setAnalysisLoading(true);
    setAnalysis(null);
    fetch("/api/meeting-analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: youtubeSource,
        clips: sorted.map((c) => ({
          id: c.id,
          start_sec: c.clip_start_sec,
          end_sec: c.clip_end_sec,
          virtue: c.bri_category_key,
          label: c.bri_label,
          dimension: c.bri_dimension,
          evidence_quote: c.evidence_quote,
        })),
      }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((data: MeetingAnalysis) => {
        if (!cancelled) setAnalysis(data);
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn("Meeting analysis failed:", err);
          setAnalysis(null);
        }
      })
      .finally(() => {
        if (!cancelled) setAnalysisLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [youtubeSource, clipsFingerprint]);

  /**
   * After analysis finishes (or on any settled frame), ensure `activeId` still exists
   * in `sorted`. Otherwise `active` falls back to `sorted[0]` and the assignment chip
   * tracks the wrong clip — especially if the clip list was refreshed while AI loaded.
   */
  useEffect(() => {
    if (analysisLoading) return;
    if (sorted.length === 0) return;
    if (sorted.some((c) => sameClipId(c.id, activeId))) return;
    const fromUrl =
      typeof window !== "undefined"
        ? Number(new URLSearchParams(window.location.search).get("clip"))
        : NaN;
    const pick =
      Number.isFinite(fromUrl) && sorted.some((c) => sameClipId(c.id, fromUrl))
        ? fromUrl
        : Number(sorted[0].id);
    setActiveId(pick);
    setPlayFrom(null);
    setSelectedAiSpanId(null);
  }, [analysisLoading, sorted, activeId]);

  const handleSelectClip = useCallback((clip: BriExample) => {
    setActiveId(Number(clip.id));
    setPlayFrom(null);
    setSelectedAiSpanId(null);
  }, []);

  const handleSelectAiFromThumb = useCallback(
    (span: VirtueSpan, segment: MeetingSegmentGroup | null) => {
      const anchorSeg =
        segment ?? findAnchorSegmentForAiSpan(segmentGroups, span);
      if (!anchorSeg || anchorSeg.briClips.length === 0) return;
      const anchor =
        anchorSeg.briClips.find((c) => sameClipId(c.id, activeId)) ?? anchorSeg.briClips[0];
      setActiveId(Number(anchor.id));
      setSelectedAiSpanId(span.id);
      setPlayFrom(span.start_sec);
    },
    [activeId, segmentGroups],
  );

  const handlePlaySpan = useCallback(
    (span: VirtueSpan) => {
      const containingClip = sorted.find(
        (c) =>
          span.start_sec < c.clip_end_sec && span.end_sec > c.clip_start_sec,
      );
      if (containingClip && !sameClipId(containingClip.id, activeId)) {
        setActiveId(Number(containingClip.id));
      }
      if (span.source === "ai") setSelectedAiSpanId(span.id);
      else setSelectedAiSpanId(null);
      setPlayFrom(span.start_sec);
    },
    [sorted, activeId],
  );

  const handleSeek = useCallback(
    (sec: number) => {
      const containingClip = sorted.find(
        (c) => sec >= c.clip_start_sec && sec < c.clip_end_sec,
      );
      if (containingClip && !sameClipId(containingClip.id, activeId)) {
        setActiveId(Number(containingClip.id));
      }
      setSelectedAiSpanId(null);
      setPlayFrom(sec);
    },
    [sorted, activeId],
  );

  const activateAssignmentKey = useCallback(
    (key: string) => {
      const resUri = parseResourceAssignmentKey(key);
      if (resUri != null) {
        window.open(
          briResourceHref(resUri),
          "_blank",
          "noopener,noreferrer",
        );
        return;
      }
      if (key.startsWith("bri:")) {
        const id = Number(key.slice(4));
        const clip = sorted.find((c) => sameClipId(c.id, id));
        if (clip) handleSelectClip(clip);
        return;
      }
      if (key.startsWith("ai:")) {
        const spanId = key.slice(3);
        const span = analysis?.spans?.find((s) => s.id === spanId && s.source === "ai");
        if (!span) return;
        const segment = findAnchorSegmentForAiSpan(segmentGroups, span);
        handleSelectAiFromThumb(span, segment);
      }
    },
    [sorted, analysis?.spans, segmentGroups, handleSelectClip, handleSelectAiFromThumb],
  );

  const toggleAssignmentKey = useCallback((key: string) => {
    setAssignmentKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }, []);

  const resourceUrisInAssignment = useMemo(() => {
    const s = new Set<string>();
    for (const k of assignmentKeys) {
      const u = parseResourceAssignmentKey(k);
      if (u) s.add(u);
    }
    return s;
  }, [assignmentKeys]);

  const toggleResourceInAssignment = useCallback(
    (uri: string) => {
      toggleAssignmentKey(resourceAssignmentKey(uri));
    },
    [toggleAssignmentKey],
  );

  const toggleAddToAssignment = useCallback(
    (clipId: number) => {
      const id = Number(clipId);
      if (!Number.isFinite(id)) return;
      toggleAssignmentKey(briAssignmentKey(id));
    },
    [toggleAssignmentKey],
  );

  const handleFitClipsOnTimeline = useCallback(() => {
    const full = recordingDurationSec(sorted, analysis?.spans ?? []);
    const range = clipsAndAiTimeRange(sorted, analysis?.spans ?? []);
    if (!range) {
      setTlZoom(1);
      setTlPan(0);
      return;
    }
    const { zoom, pan } = fitTimelineZoomPan(full, range);
    setTlZoom(zoom);
    setTlPan(pan);
  }, [sorted, analysis?.spans]);

  useEffect(() => {
    const root = thumbStripRef.current;
    if (!root) return;
    if (selectedAiSpanId) {
      const aiEl = root.querySelector<HTMLElement>(
        `[data-ai-span-id="${selectedAiSpanId}"]`,
      );
      if (aiEl) {
        aiEl.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
        return;
      }
    }
    const nodes = root.querySelectorAll<HTMLElement>("[data-clip-ids]");
    const el = Array.from(nodes).find((node) => {
      const raw = node.getAttribute("data-clip-ids");
      const ids = raw?.split(",").map(Number) ?? [];
      return ids.some((n) => sameClipId(n, activeId));
    });
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [activeId, selectedAiSpanId]);

  const location = clipLocationLabel(active);

  const displayFacet = useMemo((): ClipDisplayFacet => {
    if (selectedAiSpanId) {
      const span = analysis?.spans?.find(
        (s) => s.id === selectedAiSpanId && s.source === "ai",
      );
      if (span) {
        return {
          source: "ai",
          label: span.label,
          dimension: span.dimension,
          evidence_quote: span.evidence_quote || "",
          reason: span.reason,
          virtueKey:
            span.dimension === "civic_virtue" ? span.virtue : undefined,
        };
      }
    }
    return {
      source: "bri",
      label: active.bri_label,
      dimension: active.bri_dimension,
      evidence_quote: active.evidence_quote,
      virtueKey:
        active.bri_dimension === "civic_virtue"
          ? active.bri_category_key
          : undefined,
    };
  }, [selectedAiSpanId, analysis?.spans, active]);

  const currentAssignmentKey = useMemo(
    () =>
      displayFacet.source === "ai" && selectedAiSpanId
        ? aiAssignmentKey(selectedAiSpanId)
        : briAssignmentKey(active.id),
    [displayFacet.source, selectedAiSpanId, active.id],
  );
  const activeClipInAssignment = assignmentKeysSet.has(currentAssignmentKey);

  const timelineAddedBriClipIds = useMemo(() => {
    const s = new Set<number>();
    for (const k of assignmentKeys) {
      if (k.startsWith("bri:")) {
        const id = Number(k.slice(4));
        if (Number.isFinite(id)) s.add(id);
      }
    }
    return s;
  }, [assignmentKeys]);

  const playHead = playFrom ?? active.clip_start_sec;
  const highlightedAiSpanId = useMemo(() => {
    for (const s of analysis?.spans ?? []) {
      if (s.source !== "ai") continue;
      if (playHead >= s.start_sec && playHead < s.end_sec) return s.id;
    }
    return null;
  }, [analysis?.spans, playHead]);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-bri-muted hover:text-bri-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Library
        </Link>
        <span className="text-bri-muted">›</span>
        <span className="font-medium text-bri-ink">{location}</span>
        <span className="text-bri-muted">›</span>
        <span className="text-bri-muted">{topicLabel(active.primary_topic)}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* LEFT COLUMN — Player, controls, thumbs, current-clip card */}
        <div className="min-w-0 space-y-4">
          {/* Player */}
          <div className="overflow-hidden rounded-xl border border-bri-line bg-black shadow-card">
            <div className="aspect-video">
              <iframe
                key={iframeKey}
                src={youtubeEmbedUrl(youtubeSource, startSec)}
                title={active.meeting_title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>

          {/* Player chrome — toggle / zoom / time / clip */}
          <div className="min-w-0 space-y-3 rounded-xl border border-bri-line bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex rounded-md border border-bri-line p-0.5 text-xs"
                role="group"
                aria-label="How to browse moments in this meeting"
              >
                <button
                  type="button"
                  onClick={() => setMomentView("timeline")}
                  aria-pressed={momentView === "timeline"}
                  className={clsx(
                    "inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium transition",
                    momentView === "timeline"
                      ? "bg-bri-ink text-white"
                      : "text-bri-muted hover:text-bri-ink",
                  )}
                >
                  <Sliders className="h-3 w-3" /> Timeline
                </button>
                <button
                  type="button"
                  onClick={() => setMomentView("list")}
                  aria-pressed={momentView === "list"}
                  className={clsx(
                    "inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium transition",
                    momentView === "list"
                      ? "bg-bri-ink text-white"
                      : "text-bri-muted hover:text-bri-ink",
                  )}
                >
                  <ListIcon className="h-3 w-3" /> List
                </button>
              </div>
              <div className="ml-2 flex min-w-0 flex-wrap items-center gap-2 text-bri-muted">
                <button
                  type="button"
                  onClick={() => {
                    setTlZoom((z) => {
                      const nz = Math.max(1, z - 1);
                      if (nz <= 1) setTlPan(0);
                      return nz;
                    });
                  }}
                  disabled={tlZoom <= 1}
                  className="rounded p-0.5 text-bri-muted hover:bg-bri-bg hover:text-bri-ink disabled:opacity-30"
                  aria-label="Zoom timeline out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={24}
                  step={1}
                  value={tlZoom}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setTlZoom(v);
                    if (v <= 1) setTlPan(0);
                  }}
                  className="h-1 w-24 cursor-pointer accent-bri-ink"
                  aria-label="Timeline zoom — higher shows fewer seconds spread wider"
                />
                <button
                  type="button"
                  onClick={() => setTlZoom((z) => Math.min(24, z + 1))}
                  className="rounded p-0.5 text-bri-muted hover:bg-bri-bg hover:text-bri-ink"
                  aria-label="Zoom timeline in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <span className="whitespace-nowrap text-xs text-bri-ink" title="Full recording length used for the timeline">
                  {Math.round(recordingSec)}s
                </span>
                <button
                  type="button"
                  onClick={handleFitClipsOnTimeline}
                  className="whitespace-nowrap rounded border border-bri-line bg-white px-2 py-0.5 text-[10px] font-semibold text-bri-ink hover:bg-bri-bg"
                  title="Zoom and pan so BRI clips and AI moments fill the bar"
                >
                  Fit clips
                </button>
                {tlZoom > 1 ? (
                  <div className="flex min-w-[140px] max-w-full flex-1 basis-[140px] items-center gap-1.5 sm:max-w-xs">
                    <span className="hidden text-[10px] uppercase tracking-wide text-bri-muted sm:inline">
                      Pan
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={1}
                      value={Math.round(tlPan * 1000)}
                      onChange={(e) => setTlPan(Number(e.target.value) / 1000)}
                      className="h-1 min-w-0 flex-1 cursor-pointer accent-bri-blue"
                      aria-label="Pan the visible timeline window"
                    />
                  </div>
                ) : null}
              </div>
              <div className="ml-auto text-xs text-bri-muted">
                <span className="font-semibold text-bri-ink">
                  {formatTime(active.clip_start_sec)}
                </span>
                {" / "}
                {formatTime(
                  Math.max(...sorted.map((c) => c.clip_end_sec)),
                )}
              </div>
            </div>

            {momentView === "timeline" ? (
              <Timeline
                clips={sorted}
                spans={analysis?.spans ?? []}
                activeId={activeId}
                onSelect={handleSelectClip}
                onPlaySpan={handlePlaySpan}
                onAddClip={toggleAddToAssignment}
                addedClipIds={timelineAddedBriClipIds}
                zoom={tlZoom}
                pan={tlPan}
              />
            ) : (
              <div className="max-h-72 space-y-1 overflow-y-auto rounded-md border border-bri-line bg-bri-bg/50 p-2">
                {stripItems.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs text-bri-muted">
                    No clips or AI-aligned moments yet.
                  </p>
                ) : (
                  stripItems.map((item) =>
                    item.kind === "bri" ? (
                      <div
                        key={`seg-${item.segment.clip_start_sec}-${item.segment.clip_end_sec}`}
                        className={clsx(
                          "rounded-md border px-2.5 py-2 text-xs transition",
                          item.segment.briClips.some((c) => sameClipId(c.id, activeId)) &&
                            selectedAiSpanId === null
                            ? "border-bri-ink bg-white shadow-sm"
                            : "border-transparent bg-white/60 hover:border-bri-line hover:bg-white",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono tabular-nums text-bri-muted">
                            {formatTime(item.segment.clip_start_sec)}–
                            {formatTime(item.segment.clip_end_sec)}
                          </span>
                          <span className="rounded bg-bri-blue/15 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-bri-blue">
                            BRI
                          </span>
                          {item.segment.briClips.map((c) => {
                            const virtueTip =
                              c.bri_dimension === "civic_virtue"
                                ? civicVirtueExplanation(c.bri_category_key)
                                : undefined;
                            return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => handleSelectClip(c)}
                              title={
                                virtueTip
                                  ? `${c.bri_label} — ${virtueTip}`
                                  : undefined
                              }
                              className={clsx(
                                "rounded px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide ring-1 transition",
                                c.bri_dimension === "civic_virtue"
                                  ? "bg-[#C8A24A]/25 text-[#5c4510] ring-[#C8A24A]/40 hover:bg-[#C8A24A]/35"
                                  : "bg-bri-cyan/20 text-bri-blue ring-bri-cyan/30 hover:bg-bri-cyan/30",
                                sameClipId(c.id, activeId) && selectedAiSpanId === null
                                  ? "ring-2 ring-bri-ink ring-offset-1"
                                  : "",
                              )}
                            >
                              {c.bri_label}
                            </button>
                            );
                          })}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-bri-ink/90">
                          {item.segment.briClips.find((c) => sameClipId(c.id, activeId))
                            ?.evidence_quote?.trim() ||
                            item.segment.briClips[0].evidence_quote?.trim() ||
                            item.segment.briClips[0].description}
                        </p>
                      </div>
                    ) : (
                      <button
                        key={item.span.id}
                        type="button"
                        onClick={() =>
                          handleSelectAiFromThumb(
                            item.span,
                            findAnchorSegmentForAiSpan(segmentGroups, item.span),
                          )
                        }
                        className={clsx(
                          "flex w-full flex-col gap-0.5 rounded-md border px-2.5 py-2 text-left text-xs transition",
                          highlightedAiSpanId === item.span.id ||
                            selectedAiSpanId === item.span.id
                            ? "border-bri-orange/60 bg-white shadow-sm"
                            : "border-transparent bg-white/60 hover:border-bri-line hover:bg-white",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono tabular-nums text-bri-muted">
                            {formatTime(item.span.start_sec)}–
                            {formatTime(item.span.end_sec)}
                          </span>
                          <span className="rounded border border-dashed border-bri-orange/50 bg-bri-orange/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-bri-orange">
                            AI · virtue
                          </span>
                          <span className="rounded bg-[#C8A24A]/25 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-[#5c4510]">
                            {item.span.label}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-[11px] leading-snug text-bri-ink/90">
                          {item.span.reason}
                        </p>
                        {item.span.evidence_quote ? (
                          <p className="line-clamp-2 border-l-2 border-bri-orange/40 pl-2 text-[10px] italic text-bri-muted">
                            “{item.span.evidence_quote}”
                          </p>
                        ) : null}
                      </button>
                    ),
                  )
                )}
              </div>
            )}

            {analysisLoading && (
              <div className="flex items-center gap-2 rounded-md border border-dashed border-bri-line bg-bri-bg/50 px-3 py-2 text-[11px] text-bri-muted">
                <Loader2 className="h-3 w-3 animate-spin" />
                Fetching full meeting transcript and aligning to civic virtues…
              </div>
            )}
            {!analysisLoading && analysis?.spans && analysis.spans.length > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-bri-line bg-bri-bg/50 px-3 py-2 text-[11px] text-bri-muted">
                <Sparkles className="mt-0.5 h-3 w-3 text-bri-blue" />
                <span>
                  <span className="font-semibold text-bri-ink">
                    {analysis.spans.filter((s) => s.source === "ai").length} AI virtue
                    moment
                    {analysis.spans.filter((s) => s.source === "ai").length === 1
                      ? ""
                      : "s"}
                  </span>{" "}
                  are mapped across the full recording. Each one appears as a
                  dashed band on the timeline and as its own thumbnail in{" "}
                  <span className="font-medium text-bri-ink/90">
                    Clips in this meeting
                  </span>{" "}
                  (use the arrows to slide the strip). The timeline starts zoomed
                  to where clips and AI markers sit when they cover less than the
                  full recording; use{" "}
                  <span className="font-medium text-bri-ink/90">Fit clips</span>{" "}
                  or the zoom slider to adjust. Click any thumbnail to jump the
                  player; List view matches the same order.
                </span>
              </div>
            )}

          </div>

          {/* Thumbnail strip */}
          <div className="min-w-0 max-w-full rounded-xl border border-bri-line bg-white p-4">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
                  Clips in this meeting
                </div>
                <div className="text-sm text-bri-ink">
                  {stripItems.length} thumbnail{stripItems.length === 1 ? "" : "s"}{" "}
                  in meeting order
                  <span className="text-bri-muted">
                    {" "}
                    ({segmentGroups.length} BRI
                    {aiVirtueMomentCount > 0
                      ? ` · ${aiVirtueMomentCount} AI virtue`
                      : ""}
                    )
                  </span>
                  {segmentGroups.some((s) => s.briClips.length > 1) ? (
                    <span className="text-bri-muted">
                      {" "}
                      — tap a gold/blue badge on a BRI card to switch evidence
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <MeetingClipSlider scrollerRef={thumbStripRef}>
              {stripItems.map((item, idx) => {
                const displayIndex = idx + 1;
                if (item.kind === "bri") {
                  return (
                    <div
                      key={`bri-${item.segment.clip_start_sec}-${item.segment.clip_end_sec}`}
                      className="snap-start shrink-0"
                    >
                      <ClipThumb
                        segment={item.segment}
                        displayIndex={displayIndex}
                        activeClipId={activeId}
                        selectedAiSpanId={selectedAiSpanId}
                        onSelectPrimary={() =>
                          handleSelectClip(item.segment.briClips[0])
                        }
                        onSelectBriClip={handleSelectClip}
                      />
                    </div>
                  );
                }
                const anchorSeg =
                  findAnchorSegmentForAiSpan(segmentGroups, item.span) ??
                  segmentGroups[0] ??
                  null;
                const anchorClip = anchorSeg?.briClips[0] ?? sorted[0]!;
                return (
                  <div
                    key={`ai-${item.span.id}`}
                    className="snap-start shrink-0"
                  >
                    <AiVirtueThumb
                      span={item.span}
                      displayIndex={displayIndex}
                      anchorClip={anchorClip}
                      selectedAiSpanId={selectedAiSpanId}
                      onSelect={() =>
                        handleSelectAiFromThumb(item.span, anchorSeg)
                      }
                    />
                  </div>
                );
              })}
            </MeetingClipSlider>
          </div>

          {/* Current clip card + collapsible transcript */}
          <CurrentClipCard
            key={active.id}
            clip={active}
            facet={displayFacet}
            stripPosition={stripPosition}
            clipInAssignment={activeClipInAssignment}
            totalClipsInAssignment={assignmentKeys.length}
            onAddToAssignment={() => toggleAssignmentKey(currentAssignmentKey)}
            resourceUrisInAssignment={resourceUrisInAssignment}
            onToggleResourceInAssignment={toggleResourceInAssignment}
          />

          <div className="overflow-hidden rounded-xl border border-bri-line bg-white shadow-card">
            <button
              type="button"
              onClick={() => setTranscriptOpen((o) => !o)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-bri-ink hover:bg-bri-bg/70"
              aria-expanded={transcriptOpen}
            >
              <span className="flex items-center gap-2">
                <ScrollText className="h-4 w-4 shrink-0 text-bri-muted" />
                Full transcript
                {analysisLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-bri-muted" />
                ) : null}
              </span>
              <ChevronDown
                className={clsx(
                  "h-4 w-4 shrink-0 text-bri-muted transition-transform",
                  transcriptOpen && "rotate-180",
                )}
              />
            </button>
            {transcriptOpen ? (
              <div className="border-t border-bri-line">
                <Transcript
                  clip={active}
                  allClips={sorted}
                  fullTranscript={analysis?.transcript}
                  spans={analysis?.spans}
                  loading={analysisLoading}
                  onSeek={handleSeek}
                  embedded
                />
              </div>
            ) : null}
          </div>
        </div>

        {/* RIGHT — selection + student assignment */}
        <aside className="lg:sticky lg:top-20 lg:flex lg:h-[calc(100vh-5.5rem)] lg:min-h-0 lg:w-full lg:max-w-[360px] lg:flex-col lg:min-w-0">
          <MeetingAssignmentPanel
            activeClip={active}
            displayFacet={displayFacet}
            clips={sorted}
            activeId={activeId}
            assignmentKeys={assignmentKeys}
            spans={analysis?.spans}
            stripPosition={stripPosition}
            stripIndexForClip={stripIndexForClip}
            stripIndexForAiSpan={stripIndexForAiSpan}
            onToggleAssignmentKey={toggleAssignmentKey}
            onActivateAssignmentKey={activateAssignmentKey}
            onAddClip={toggleAddToAssignment}
            onSelectClip={handleSelectClip}
            onAssignToStudents={openShareLmsModal}
          />
        </aside>
      </div>

      <ShareLmsModal
        open={shareLmsOpen}
        onClose={() => setShareLmsOpen(false)}
        contextTitle={`${active.meeting_title} — ${topicLabel(active.primary_topic)} · Clip ${active.id}`}
        shareUrl={shareUrl}
      />
    </div>
  );
}
