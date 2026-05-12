"use client";

import { useMemo } from "react";
import clsx from "@/lib/clsx";
import { formatTime, topicLabel } from "@/lib/bri";
import { sameClipId } from "@/lib/clipIds";
import { briAssignmentKey, parseAiAssignmentKey, parseBriAssignmentKey, parseResourceAssignmentKey, resourceAssignmentKey } from "@/lib/assignmentKeys";
import type { BriExample, BriResourceRef } from "@/lib/types";
import type { VirtueSpan } from "@/lib/analysis";
import type { ClipDisplayFacet, StripPosition } from "./CurrentClipCard";
import { GraduationCap, Plus, User, X, BookOpen } from "lucide-react";

function resourceKindLabel(kind: string): string {
  const labels: Record<string, string> = {
    lesson: "Lesson",
    article: "Article",
    video: "Video",
    primary_source: "Primary source",
    activity: "Activity",
  };
  return labels[kind] ?? "Resource";
}

function anchorClipForSpan(clips: BriExample[], span: VirtueSpan): BriExample | undefined {
  return clips.find(
    (c) => span.start_sec < c.clip_end_sec && span.end_sec > c.clip_start_sec,
  );
}

interface MeetingAssignmentPanelProps {
  activeClip: BriExample;
  displayFacet: ClipDisplayFacet;
  clips: BriExample[];
  activeId: number;
  assignmentKeys: readonly string[];
  spans: VirtueSpan[] | undefined;
  stripPosition: StripPosition | null;
  /** 1-based meeting thumbnail strip index for a BRI clip id, if present. */
  stripIndexForClip: (clipId: number) => number | null;
  stripIndexForAiSpan: (spanId: string) => number | null;
  onToggleAssignmentKey: (key: string) => void;
  onActivateAssignmentKey: (key: string) => void;
  onAddClip: (clipId: number) => void;
  onSelectClip: (clip: BriExample) => void;
  /** Opens LMS share flow (Google Classroom, Canvas, Schoology). */
  onAssignToStudents: () => void;
}

type AddedRow =
  | { kind: "bri"; key: string; clip: BriExample; stripN: number | null }
  | {
      kind: "ai";
      key: string;
      span: VirtueSpan;
      anchor: BriExample;
      stripN: number | null;
    }
  | { kind: "resource"; key: string; ref: BriResourceRef };

export function MeetingAssignmentPanel({
  activeClip,
  displayFacet,
  clips,
  activeId,
  assignmentKeys,
  spans,
  stripPosition,
  stripIndexForClip,
  stripIndexForAiSpan,
  onToggleAssignmentKey,
  onActivateAssignmentKey,
  onAddClip,
  onSelectClip,
  onAssignToStudents,
}: MeetingAssignmentPanelProps) {
  const meetingResourcesByUri = useMemo(() => {
    const m = new Map<string, BriResourceRef>();
    for (const c of clips) {
      for (const r of c.bri_resource_refs ?? []) {
        if (!m.has(r.uri)) m.set(r.uri, r);
      }
    }
    return m;
  }, [clips]);

  const meetingResources = useMemo(
    () =>
      [...meetingResourcesByUri.values()].sort((a, b) =>
        a.title.localeCompare(b.title),
      ),
    [meetingResourcesByUri],
  );

  const addedSorted = useMemo((): AddedRow[] => {
    const rows: AddedRow[] = [];
    for (const key of assignmentKeys) {
      const briId = parseBriAssignmentKey(key);
      if (briId != null) {
        const clip = clips.find((c) => sameClipId(c.id, briId));
        if (clip) {
          rows.push({
            kind: "bri",
            key,
            clip,
            stripN: stripIndexForClip(Number(clip.id)),
          });
        }
        continue;
      }
      const spanId = parseAiAssignmentKey(key);
      if (spanId != null) {
        const span = spans?.find((s) => s.id === spanId && s.source === "ai");
        if (span) {
          const anchor = anchorClipForSpan(clips, span) ?? clips[0];
          if (anchor) {
            rows.push({
              kind: "ai",
              key,
              span,
              anchor,
              stripN: stripIndexForAiSpan(spanId),
            });
          }
        }
      }
      const resUri = parseResourceAssignmentKey(key);
      if (resUri != null) {
        const ref = meetingResourcesByUri.get(resUri);
        if (ref) rows.push({ kind: "resource", key, ref });
      }
    }
    rows.sort((a, b) => {
      const rank = (row: AddedRow) =>
        row.kind === "resource"
          ? { strip: 1_000_000, t: 0, tie: row.ref.title }
          : {
              strip: row.stripN ?? 9999,
              t:
                row.kind === "bri"
                  ? row.clip.clip_start_sec
                  : row.span.start_sec,
              tie: "",
            };
      const ra = rank(a);
      const rb = rank(b);
      if (ra.strip !== rb.strip) return ra.strip - rb.strip;
      if (ra.t !== rb.t) return ra.t - rb.t;
      return ra.tie.localeCompare(rb.tie);
    });
    return rows;
  }, [
    assignmentKeys,
    clips,
    spans,
    stripIndexForClip,
    stripIndexForAiSpan,
    meetingResourcesByUri,
  ]);

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col gap-4 rounded-xl border border-bri-line bg-white p-4 shadow-card">
      <div className="shrink-0">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
          Selected clip
        </div>
        <div className="mt-2 rounded-lg border border-bri-line bg-bri-bg/60 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-bri-blue">
            {displayFacet.label}
            {displayFacet.source === "ai" ? (
              <span className="ml-1 font-normal normal-case text-bri-muted">
                · AI alignment
              </span>
            ) : null}
          </div>
          <div className="mt-1.5 text-sm font-bold leading-snug text-bri-ink">
            {topicLabel(activeClip.primary_topic)}
          </div>
          <div className="mt-1 font-mono text-[11px] tabular-nums text-bri-muted">
            {formatTime(activeClip.clip_start_sec)} –{" "}
            {formatTime(activeClip.clip_end_sec)}
          </div>
          {stripPosition ? (
            <div className="mt-2 text-[11px] font-medium text-bri-ink/90">
              Meeting strip: #{stripPosition.current} of {stripPosition.total}
            </div>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onAssignToStudents}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-bri-ink py-2.5 text-sm font-semibold text-white hover:bg-bri-ink/90"
        >
          <GraduationCap className="h-4 w-4" />
          Assign to students
        </button>
        <p className="mt-2 text-center text-[10px] text-bri-muted">
          Opens LMS options (Classroom, Canvas, Schoology) to share this meeting
          link — mockup.
        </p>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col border-t border-bri-line pt-3">
        <div className="mb-2 flex shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
          <User className="h-3.5 w-3.5" />
          Clips in this meeting
        </div>
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden pr-0.5">
          {clips.map((c) => {
            const key = briAssignmentKey(Number(c.id));
            const added = assignmentKeys.includes(key);
            const selected = sameClipId(c.id, activeId);
            const stripN = stripIndexForClip(c.id);
            return (
              <li
                key={c.id}
                className={clsx(
                  "flex items-center gap-2 rounded-lg border px-2 py-1.5 transition",
                  selected
                    ? "border-bri-ink/40 bg-bri-bg/80"
                    : "border-transparent hover:bg-bri-bg/60",
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectClip(c)}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="line-clamp-2 text-sm font-medium text-bri-ink">
                    {topicLabel(c.primary_topic)}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-bri-muted">
                    {stripN != null ? (
                      <span className="font-mono font-semibold tabular-nums text-bri-blue">
                        #{stripN}{" "}
                      </span>
                    ) : null}
                    {c.bri_label} · {formatTime(c.clip_start_sec)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddClip(c.id)}
                  className={clsx(
                    "inline-flex shrink-0 items-center gap-0.5 rounded-md border px-2 py-1 text-[11px] font-semibold transition",
                    added
                      ? "border-bri-teal/50 bg-bri-teal/10 text-bri-teal hover:border-bri-teal hover:bg-bri-teal/20"
                      : "border-bri-line bg-white text-bri-ink hover:border-bri-blue/40 hover:bg-bri-bg",
                  )}
                  aria-label={
                    added
                      ? `Remove clip ${c.id} from assignment`
                      : `Add clip ${c.id} to assignment`
                  }
                >
                  {added ? (
                    <>
                      <X className="h-3 w-3" /> Remove
                    </>
                  ) : (
                    <>
                      <Plus className="h-3 w-3" /> Add
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {meetingResources.length > 0 ? (
          <>
            <div className="mb-2 mt-3 flex shrink-0 items-center gap-1.5 border-t border-bri-line pt-3 text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
              <BookOpen className="h-3.5 w-3.5" />
              BRI resources (this meeting)
            </div>
            <ul className="max-h-36 shrink-0 space-y-1 overflow-y-auto overflow-x-hidden pr-0.5">
              {meetingResources.map((r) => {
                const rk = resourceAssignmentKey(r.uri);
                const added = assignmentKeys.includes(rk);
                return (
                  <li
                    key={r.uri}
                    className="flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 hover:bg-bri-bg/60"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-medium text-bri-ink">
                        {r.title}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-bri-muted">
                        {resourceKindLabel(r.kind)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleAssignmentKey(rk)}
                      className={clsx(
                        "inline-flex shrink-0 items-center gap-0.5 rounded-md border px-2 py-1 text-[11px] font-semibold transition",
                        added
                          ? "border-bri-teal/50 bg-bri-teal/10 text-bri-teal hover:border-bri-teal hover:bg-bri-teal/20"
                          : "border-bri-line bg-white text-bri-ink hover:border-bri-blue/40 hover:bg-bri-bg",
                      )}
                      aria-label={
                        added
                          ? `Remove resource from assignment: ${r.title}`
                          : `Add resource to assignment: ${r.title}`
                      }
                    >
                      {added ? (
                        <>
                          <X className="h-3 w-3" /> Remove
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" /> Add
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
      </div>

      {addedSorted.length > 0 ? (
        <div className="shrink-0 rounded-lg border border-bri-teal/30 bg-bri-teal/[0.06] p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-bri-teal">
            Added to assignment ({addedSorted.length})
          </div>
          <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
            {addedSorted.map((row) => {
              if (row.kind === "bri") {
                return (
                  <li
                    key={row.key}
                    className="flex items-start justify-between gap-2 rounded-md border border-bri-line/60 bg-white/90 px-2 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onActivateAssignmentKey(row.key)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-bri-blue">
                        #{row.stripN ?? "—"}
                      </span>
                      <span className="ml-1.5 font-medium text-bri-ink">
                        {topicLabel(row.clip.primary_topic)}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] tabular-nums text-bri-muted">
                        {formatTime(row.clip.clip_start_sec)} –{" "}
                        {formatTime(row.clip.clip_end_sec)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleAssignmentKey(row.key)}
                      className="shrink-0 rounded p-0.5 text-bri-muted hover:bg-bri-bg hover:text-bri-ink"
                      aria-label={`Remove clip ${row.clip.id} from assignment`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                );
              }
              if (row.kind === "ai") {
                return (
                  <li
                    key={row.key}
                    className="flex items-start justify-between gap-2 rounded-md border border-bri-line/60 bg-white/90 px-2 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onActivateAssignmentKey(row.key)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-bri-orange">
                        #{row.stripN ?? "—"}
                      </span>
                      <span className="ml-1.5 rounded bg-bri-orange/15 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-bri-orange">
                        AI
                      </span>
                      <span className="ml-1.5 font-medium text-bri-ink">
                        {row.span.label}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-bri-muted">
                        {topicLabel(row.anchor.primary_topic)} ·{" "}
                        {formatTime(row.span.start_sec)} –{" "}
                        {formatTime(row.span.end_sec)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleAssignmentKey(row.key)}
                      className="shrink-0 rounded p-0.5 text-bri-muted hover:bg-bri-bg hover:text-bri-ink"
                      aria-label="Remove AI moment from assignment"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                );
              }
              return (
                <li
                  key={row.key}
                  className="flex items-start justify-between gap-2 rounded-md border border-bri-line/60 bg-white/90 px-2 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onActivateAssignmentKey(row.key)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="rounded bg-bri-gold/25 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-[#7A5C16]">
                      Resource
                    </span>
                    <span className="ml-1.5 font-medium text-bri-ink">
                      {row.ref.title}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-bri-muted">
                      {resourceKindLabel(row.ref.kind)} · Opens BRI site
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleAssignmentKey(row.key)}
                    className="shrink-0 rounded p-0.5 text-bri-muted hover:bg-bri-bg hover:text-bri-ink"
                    aria-label={`Remove resource from assignment: ${row.ref.title}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
