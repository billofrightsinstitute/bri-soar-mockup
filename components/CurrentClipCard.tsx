"use client";

import { useState } from "react";
import {
  Scissors,
  BookOpen,
  Volume2,
  Languages,
  AlertTriangle,
  Info,
  ExternalLink,
  Newspaper,
  PlayCircle,
  ScrollText,
  ClipboardList,
  Sparkles,
  Plus,
  Check,
  type LucideIcon,
} from "lucide-react";
import { Chip, DimensionChip } from "./Chip";
import clsx from "@/lib/clsx";
import {
  clipLocationLabel,
  civicVirtueExplanation,
  formatDuration,
  formatTime,
  topicLabel,
} from "@/lib/bri";
import { briResourceHref } from "@/lib/briResourceLinks";
import { gopoUnitLabel, type BriGopoUnitId } from "@/lib/gopoUnits";
import type { BriDimension, BriExample, BriResourceRef } from "@/lib/types";
import { PairBriLessonModal } from "./PairBriLessonModal";

export interface ClipDisplayFacet {
  source: "bri" | "ai";
  label: string;
  dimension: BriDimension;
  evidence_quote: string;
  reason?: string;
  /** BRI virtue key (`bri_category_key` or AI `virtue`); used for civic-virtue tooltips. */
  virtueKey?: string;
}

const RESOURCE_META: Record<
  string,
  { label: string; icon: LucideIcon; accent: string }
> = {
  lesson: {
    label: "Lesson",
    icon: BookOpen,
    accent: "bg-bri-blueSoft text-bri-blue",
  },
  article: {
    label: "Article",
    icon: Newspaper,
    accent: "bg-bri-goldSoft text-[#7A5C16]",
  },
  video: {
    label: "Video",
    icon: PlayCircle,
    accent: "bg-bri-cyan/15 text-bri-cyan",
  },
  primary_source: {
    label: "Primary Source",
    icon: ScrollText,
    accent: "bg-bri-goldSoft text-[#7A5C16]",
  },
  activity: {
    label: "Activity",
    icon: ClipboardList,
    accent: "bg-bri-teal/15 text-bri-teal",
  },
};

function resourceMeta(kind: string) {
  return (
    RESOURCE_META[kind] ?? {
      label: "Resource",
      icon: Sparkles,
      accent: "bg-bri-bg text-bri-muted",
    }
  );
}

export interface StripPosition {
  current: number;
  total: number;
}

export function CurrentClipCard({
  clip,
  facet,
  onAddToAssignment,
  clipInAssignment,
  totalClipsInAssignment = 0,
  stripPosition,
  resourceUrisInAssignment,
  onToggleResourceInAssignment,
}: {
  clip: BriExample;
  facet: ClipDisplayFacet;
  /** Toggle current moment (BRI clip or AI span) in the assignment list. */
  onAddToAssignment?: () => void;
  /** Whether **this** clip is in the assignment (must match the active clip’s id). */
  clipInAssignment: boolean;
  /** How many clips are already in the assignment rail (for multi-clip hint). */
  totalClipsInAssignment?: number;
  /** Index in the meeting thumbnail strip (1-based), for referencing this moment. */
  stripPosition?: StripPosition | null;
  /** URIs of BRI resources already in the assignment (right rail). */
  resourceUrisInAssignment?: ReadonlySet<string>;
  onToggleResourceInAssignment?: (uri: string) => void;
}) {
  const [pairLessonOpen, setPairLessonOpen] = useState(false);
  const [pairedGopoUnit, setPairedGopoUnit] = useState<BriGopoUnitId | null>(null);

  return (
    <div className="rounded-xl border border-bri-line bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-1.5">
        <DimensionChip
          dimension={facet.dimension}
          label={facet.label}
          title={
            facet.dimension === "civic_virtue" && facet.virtueKey
              ? civicVirtueExplanation(facet.virtueKey)
              : undefined
          }
        />
        {facet.source === "ai" && (
          <Chip variant="neutral" size="xs" icon={<Sparkles className="h-3 w-3 text-bri-orange" />}>
            AI-aligned moment
          </Chip>
        )}
        {clip.vice_observed && (
          <Chip variant="vice" size="xs" icon={<AlertTriangle className="h-3 w-3" />}>
            Vice observed
          </Chip>
        )}
        {clip.safety_flags.length > 0 && (
          <Chip variant="safety" size="xs" icon={<Info className="h-3 w-3" />}>
            Review before classroom use
          </Chip>
        )}
        <span className="ml-auto text-[11px] text-bri-muted">
          Confidence {clip.confidence.toFixed(2)}
        </span>
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold tracking-tight text-bri-ink">
            {topicLabel(clip.primary_topic)}
          </h2>
          <span className="text-xs text-bri-muted">{clipLocationLabel(clip)}</span>
        </div>
        {onAddToAssignment && (
          <button
            type="button"
            onClick={() => onAddToAssignment?.()}
            aria-label={
              stripPosition
                ? clipInAssignment
                  ? `Remove clip ${stripPosition.current} from assignment`
                  : `Add clip ${stripPosition.current} to assignment`
                : clipInAssignment
                  ? "Remove clip from assignment"
                  : "Add clip to assignment"
            }
            className={clsx(
              "inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition",
              clipInAssignment
                ? "border-bri-teal/50 bg-bri-teal/10 text-bri-teal hover:bg-bri-teal/20"
                : "border-bri-line bg-white text-bri-ink hover:bg-bri-bg",
            )}
          >
            {clipInAssignment ? (
              <>
                <Check className="h-3.5 w-3.5 text-bri-teal" /> In assignment
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Add clip
                {stripPosition ? ` #${stripPosition.current}` : ""}
              </>
            )}
          </button>
        )}
      </div>
      {onAddToAssignment && !clipInAssignment && totalClipsInAssignment > 0 ? (
        <p className="mt-1.5 max-w-md text-[10px] leading-snug text-bri-muted">
          {totalClipsInAssignment} clip{totalClipsInAssignment === 1 ? "" : "s"} already in
          this assignment. You can add more — each appears in the list on the right.
        </p>
      ) : null}

      <div className="mt-1 text-sm text-bri-muted">
        {formatTime(clip.clip_start_sec)} → {formatTime(clip.clip_end_sec)}{" "}
        <span className="px-1">·</span>
        {formatDuration(clip.clip_duration_sec)}
        {stripPosition ? (
          <>
            <span className="px-1">·</span>
            <span className="font-medium text-bri-ink/80">
              Strip #{stripPosition.current} of {stripPosition.total}
            </span>
          </>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-bri-line bg-white px-3 py-1.5 text-xs font-semibold text-bri-ink hover:bg-bri-bg"
        >
          <Scissors className="h-3.5 w-3.5" /> Clip
        </button>
        <button
          type="button"
          onClick={() => setPairLessonOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-bri-line bg-white px-3 py-1.5 text-xs font-semibold text-bri-ink hover:bg-bri-bg"
        >
          <BookOpen className="h-3.5 w-3.5" /> Pair with BRI lesson
        </button>
        {pairedGopoUnit ? (
          <span className="text-[11px] text-bri-muted">
            <span className="font-medium text-bri-teal">Paired:</span>{" "}
            {gopoUnitLabel(pairedGopoUnit)}{" "}
            <button
              type="button"
              onClick={() => setPairLessonOpen(true)}
              className="font-semibold text-bri-blue underline decoration-bri-blue/40 underline-offset-2 hover:text-bri-ink"
            >
              Change
            </button>
          </span>
        ) : null}
      </div>

      <PairBriLessonModal
        open={pairLessonOpen}
        onClose={() => setPairLessonOpen(false)}
        currentUnitId={pairedGopoUnit}
        onSelectUnit={(id) => {
          setPairedGopoUnit(id);
          setPairLessonOpen(false);
        }}
      />

      <Section title="Description" body={clip.description} />
      <Section
        title="Evidence in transcript"
        body={
          facet.evidence_quote?.trim()
            ? `“${facet.evidence_quote.trim()}”`
            : "—"
        }
        accent
      />
      {facet.source === "ai" && facet.reason && (
        <Section title="Why this moment" body={facet.reason} />
      )}
      <Section title="For students" body={clip.student_context} />

      {clip.vice_observed && clip.vice_note && (
        <Section
          title="Vice / counter-example note"
          body={clip.vice_note}
          warn
        />
      )}

      <BriResources
        resources={clip.bri_resource_refs}
        resourceUrisInAssignment={resourceUrisInAssignment}
        onToggleResourceInAssignment={onToggleResourceInAssignment}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-bri-line pt-4 text-xs">
        <a
          href={clip.english_ai_audio_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-bri-line bg-white px-2 py-1 font-medium text-bri-ink hover:bg-bri-bg"
        >
          <Volume2 className="h-3.5 w-3.5" /> EN audio
        </a>
        <a
          href={clip.spanish_ai_audio_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-bri-line bg-white px-2 py-1 font-medium text-bri-ink hover:bg-bri-bg"
        >
          <Volume2 className="h-3.5 w-3.5" /> ES audio
        </a>
        <a
          href={clip.spanish_transcript_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-bri-line bg-white px-2 py-1 font-medium text-bri-ink hover:bg-bri-bg"
        >
          <Languages className="h-3.5 w-3.5" /> ES transcript
        </a>
        <span className="ml-auto text-bri-muted">Clip #{clip.id}</span>
      </div>
    </div>
  );
}

function Section({
  title,
  body,
  accent,
  warn,
}: {
  title: string;
  body: string;
  accent?: boolean;
  warn?: boolean;
}) {
  if (!body) return null;
  return (
    <div className="mt-4">
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
        {title}
      </div>
      <p
        className={
          accent
            ? "rounded-md border-l-4 border-bri-gold bg-bri-goldSoft/40 px-3 py-2 text-sm italic text-bri-ink"
            : warn
              ? "rounded-md border-l-4 border-red-400 bg-red-50 px-3 py-2 text-sm text-red-900"
              : "text-sm leading-relaxed text-bri-ink/85"
        }
      >
        {body}
      </p>
    </div>
  );
}

function BriResources({
  resources,
  resourceUrisInAssignment,
  onToggleResourceInAssignment,
}: {
  resources?: BriResourceRef[];
  resourceUrisInAssignment?: ReadonlySet<string>;
  onToggleResourceInAssignment?: (uri: string) => void;
}) {
  if (!resources || resources.length === 0) return null;

  const showAssignment = Boolean(
    onToggleResourceInAssignment && resourceUrisInAssignment,
  );

  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-bri-muted">
        <Sparkles className="h-3.5 w-3.5 text-bri-gold" />
        Pair with BRI resources
      </div>
      <ul className="space-y-2">
        {resources.map((r) => {
          const meta = resourceMeta(r.kind);
          const Icon = meta.icon;
          const inAssignment = resourceUrisInAssignment?.has(r.uri) ?? false;
          return (
            <li key={r.uri} className="flex items-stretch gap-2">
              <a
                href={briResourceHref(r.uri)}
                target="_blank"
                rel="noreferrer"
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-bri-line bg-white p-3 transition hover:border-bri-blue/40 hover:shadow-card"
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${meta.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-bri-ink group-hover:text-bri-blue">
                    {r.title}
                  </span>
                  <span className="block text-[11px] uppercase tracking-wider text-bri-muted">
                    {meta.label} · billofrightsinstitute.org
                  </span>
                </span>
                <ExternalLink className="h-4 w-4 shrink-0 text-bri-muted group-hover:text-bri-blue" />
              </a>
              {showAssignment ? (
                <button
                  type="button"
                  onClick={() => onToggleResourceInAssignment?.(r.uri)}
                  className={clsx(
                    "inline-flex w-[5.25rem] shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1 text-[10px] font-semibold leading-tight transition",
                    inAssignment
                      ? "border-bri-teal/50 bg-bri-teal/10 text-bri-teal hover:bg-bri-teal/20"
                      : "border-bri-line bg-white text-bri-ink hover:border-bri-blue/40 hover:bg-bri-bg",
                  )}
                  aria-label={
                    inAssignment
                      ? `Remove resource from assignment: ${r.title}`
                      : `Add resource to assignment: ${r.title}`
                  }
                >
                  {inAssignment ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      In list
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </>
                  )}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
