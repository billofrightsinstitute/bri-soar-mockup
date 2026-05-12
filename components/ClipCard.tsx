import Link from "next/link";
import { MapPin, AlertTriangle, Info } from "lucide-react";
import { Chip } from "./Chip";
import { SaveButton } from "./SaveButton";
import {
  clipDate,
  clipLocationLabel,
  clipYoutubeSource,
  civicVirtueExplanation,
  formatDuration,
  topicLabel,
  youtubeThumb,
} from "@/lib/bri";
import { landingVirtuePills } from "@/lib/landingVirtueStrip";
import clsx from "@/lib/clsx";
import type { BriDimension, BriExample } from "@/lib/types";

/** BRI brand palette (TEACHER_MOCKUP): navy · orange · cyan on virtue cards. */
function landingPillClassNames(dimension: BriDimension, index: number) {
  const base =
    "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal";
  const virtueFill = [
    "border-[#15294d] bg-bri-blue text-white",
    "border-[#e67700] bg-bri-orange text-white",
    "border-[#008caf] bg-bri-cyan text-white",
  ] as const;
  const principleFill = [
    "border-[#15294d] bg-bri-blue text-white",
    "border-[#008caf] bg-bri-cyan text-white",
    "border-[#2da896] bg-bri-teal text-bri-blue",
  ] as const;
  const fill = dimension === "civic_virtue" ? virtueFill[index] : principleFill[index];
  return clsx(base, fill);
}

export function ClipCard({ clip }: { clip: BriExample }) {
  const date = clipDate(clip);
  const location = clipLocationLabel(clip);
  const virtuePills = landingVirtuePills(clip);

  return (
    <Link
      href={`/meeting/${clip.media_id}?clip=${clip.id}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-bri-line bg-white shadow-card transition-shadow hover:shadow-cardHover"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
        <img
          src={youtubeThumb(clipYoutubeSource(clip))}
          alt={clip.meeting_title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          loading="lazy"
        />

        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white">
          {formatDuration(clip.clip_duration_sec)} clip
        </div>

        <SaveButton clipId={clip.id} />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center gap-1 text-[11px] text-bri-muted">
          <MapPin className="h-3 w-3" />
          <span className="truncate">{location}</span>
          <span className="px-1 opacity-60">›</span>
          <span className="truncate">{topicLabel(clip.primary_topic)}</span>
        </div>

        <h3 className="line-clamp-2 text-sm font-semibold text-bri-ink">
          {clip.meeting_title}
        </h3>

        <p className="line-clamp-2 text-xs text-bri-muted">{clip.description}</p>

        {clip.evidence_quote && (
          <p className="line-clamp-2 border-l-2 border-bri-gold pl-2 text-[11px] italic text-bri-ink/80">
            “{clip.evidence_quote}”
          </p>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {virtuePills.map((pill, index) => (
              <span
                key={pill.key}
                className={landingPillClassNames(clip.bri_dimension, index)}
                title={
                  clip.bri_dimension === "civic_virtue"
                    ? civicVirtueExplanation(pill.key)
                    : undefined
                }
              >
                {pill.label}
              </span>
            ))}
            {clip.vice_observed && (
              <Chip variant="vice" size="xs" icon={<AlertTriangle className="h-3 w-3" />}>
                Vice observed
              </Chip>
            )}
            {clip.safety_flags.length > 0 && (
              <Chip variant="safety" size="xs" icon={<Info className="h-3 w-3" />}>
                Review
              </Chip>
            )}
          </div>
          <div className="text-[11px] text-bri-muted">{date}</div>
        </div>
      </div>
    </Link>
  );
}
