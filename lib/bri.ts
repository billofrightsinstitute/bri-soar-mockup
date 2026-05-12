import type { BriDimension, BriExample } from "./types";
import {
  STUDENT_TOPIC_LABELS,
  isStudentTopicKey,
} from "./studentTopics";

export function clipYoutubeSource(clip: BriExample): string {
  // The canonical YouTube URL is the most reliable field; some `youtube_id`
  // values come back as "crawler-…" or "undefined-…" placeholders.
  return clip.youtube_url || clip.youtube_id || "";
}

export const VIRTUE_LABELS: Record<string, string> = {
  respect: "Respect",
  integrity: "Integrity",
  prudence: "Prudence",
  responsibility: "Responsibility",
  humility: "Humility",
  courage: "Courage",
  justice: "Justice",
  moderation: "Moderation",
  perseverance: "Perseverance",
  contribution: "Contribution",
};

/** Short educator-facing definitions for hover tooltips (BRI civic virtues). */
export const VIRTUE_EXPLANATIONS: Record<string, string> = {
  respect:
    "Treating others with dignity and fairness—including civil disagreement, listening, and honoring equal worth in public life.",
  integrity:
    "Acting honestly and consistently with your values, especially when no one is watching or when honesty carries a cost.",
  prudence:
    "Thinking ahead, weighing consequences, and exercising practical judgment before acting or deciding in civic matters.",
  responsibility:
    "Owning your role in the community: following through on commitments and recognizing how your choices affect others.",
  humility:
    "Recognizing the limits of what you know, welcoming correction, and crediting others rather than claiming undue credit.",
  courage:
    "Standing up for democratic principles and what is right despite pressure, ridicule, or personal inconvenience.",
  justice:
    "Fairness in how people are treated and how rules are applied, with attention to the common good—not only private interest.",
  moderation:
    "Restraint and balance in how power, speech, and passion are used so extremes do not crowd out reasoned self-governance.",
  perseverance:
    "Steady effort toward worthwhile civic goals—staying engaged through setbacks instead of walking away when things get hard.",
  contribution:
    "Investing time, voice, or service to strengthen shared institutions and improve life together in a community.",
};

/** Tooltip text for a civic-virtue category key (`bri_category_key` or AI `virtue`). */
export function civicVirtueExplanation(categoryKey: string): string | undefined {
  if (!categoryKey?.trim()) return undefined;
  const k = categoryKey.trim().toLowerCase().replace(/\s+/g, "_");
  return VIRTUE_EXPLANATIONS[k] ?? VIRTUE_EXPLANATIONS[categoryKey];
}

export const PRINCIPLE_LABELS: Record<string, string> = {
  consent_governed: "Consent of the Governed",
  equality: "Equality",
  justice_fp: "Justice",
  liberty: "Liberty",
  limited_government: "Limited Government",
  natural_rights: "Natural Rights",
  popular_sovereignty: "Popular Sovereignty",
  rule_of_law: "Rule of Law",
};

export function dimensionLabel(d: BriDimension): string {
  return d === "civic_virtue" ? "Civic Virtue" : "Founding Principle";
}

export function dimensionShort(d: BriDimension): string {
  return d === "civic_virtue" ? "VIRTUE" : "PRINCIPLE";
}

export function formatTime(seconds: number): string {
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  if (total < 60) return `${total}s`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m < 1) return `${s}s`;
  if (s === 0) return `${m}m`;
  return `${m}m ${s}s`;
}

export function youtubeThumb(raw: string): string {
  return `https://i.ytimg.com/vi/${extractYoutubeId(raw)}/hqdefault.jpg`;
}

export function extractYoutubeId(raw: string): string {
  if (!raw) return raw;
  // Full URL: https://www.youtube.com/watch?v=ID&t=… or with extra params
  const vParam = raw.match(/[?&]v=([A-Za-z0-9_-]{11})(?:[&#]|$)/);
  if (vParam) return vParam[1];
  // Short URL: https://youtu.be/ID
  const shortUrl = raw.match(/youtu\.be\/([A-Za-z0-9_-]{11})/);
  if (shortUrl) return shortUrl[1];
  // Embed URL: https://www.youtube.com/embed/ID
  const embedUrl = raw.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{11})/);
  if (embedUrl) return embedUrl[1];
  // Stored as "crawler-…": we have no usable id
  if (raw.startsWith("crawler-")) return raw;
  // Bare id, possibly prefixed (e.g. "25543-Did48AKx39M", "11092-1SPn9-mGj9k",
  // "undefined-fwpK85AYhO0"). YouTube IDs are exactly 11 chars and may contain
  // hyphens, so take the trailing 11-char ID.
  const trailing = raw.match(/[A-Za-z0-9_-]{11}$/);
  return trailing ? trailing[0] : raw;
}

export function youtubeEmbedUrl(raw: string, startSec?: number): string {
  const id = extractYoutubeId(raw);
  const start = startSec ? `?start=${Math.floor(startSec)}&autoplay=1&rel=0` : "?rel=0";
  return `https://www.youtube.com/embed/${id}${start}`;
}

// Mock locations for the educator mockup. The real `meeting_title` strings
// rarely include a state, so we assign each clip a deterministic city/state
// based on its id so the filter is meaningful and stable across renders.
const MOCK_LOCATIONS: { city: string; state: string }[] = [
  { city: "Austin", state: "Texas" },
  { city: "Houston", state: "Texas" },
  { city: "Sacramento", state: "California" },
  { city: "San Diego", state: "California" },
  { city: "Tampa", state: "Florida" },
  { city: "Orlando", state: "Florida" },
  { city: "Chicago", state: "Illinois" },
  { city: "Springfield", state: "Illinois" },
  { city: "Albany", state: "New York" },
  { city: "Buffalo", state: "New York" },
  { city: "Columbus", state: "Ohio" },
  { city: "Cleveland", state: "Ohio" },
  { city: "Atlanta", state: "Georgia" },
  { city: "Phoenix", state: "Arizona" },
  { city: "Seattle", state: "Washington" },
  { city: "Denver", state: "Colorado" },
  { city: "Boston", state: "Massachusetts" },
  { city: "Pittsburgh", state: "Pennsylvania" },
];

export function clipLocation(clip: BriExample): { city: string; state: string } {
  return MOCK_LOCATIONS[Math.abs(clip.id) % MOCK_LOCATIONS.length];
}

export function clipLocationLabel(clip: BriExample): string {
  const { city, state } = clipLocation(clip);
  return `${city}, ${state}`;
}

export function parseLocation(meetingTitle: string): string {
  // Heuristic: "City of North Ridgeville City Council..." -> "North Ridgeville"
  if (!meetingTitle) return "Local Government";
  const cityOf = meetingTitle.match(/City of ([^\u2014\u2013-]+?) (?:City Council|Council|Meeting|Work Session|Public Hearing)/i);
  if (cityOf) return cityOf[1].trim();
  const firstChunk = meetingTitle.split(/\s+[\u2014\u2013-]\s+|,\s+|\s\d/)[0];
  return firstChunk.replace(/\s+(Special|Regular|Town|Council|Meeting|Work|Session|Hearing).*$/i, "").trim() || meetingTitle;
}

export function lengthBucket(seconds: number): "Quick" | "Standard" | "Extended" {
  if (seconds < 60) return "Quick";
  if (seconds <= 180) return "Standard";
  return "Extended";
}

export function topicLabel(topic: string): string {
  if (!topic) return "General";
  if (isStudentTopicKey(topic)) return STUDENT_TOPIC_LABELS[topic];
  return topic
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function shortDate(iso?: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

// Show a real date on every card. If the meeting title doesn't encode one,
// fall back to a deterministic mock date within the last ~12 months derived
// from the clip id so it's stable across renders/SSR.
export function clipDate(clip: BriExample): string {
  const parsed = meetingDateFromTitle(clip.meeting_title);
  if (parsed) return parsed;
  const base = new Date(Date.UTC(2026, 4, 1));
  const daysBack = (Math.abs(clip.id) * 17) % 330;
  base.setUTCDate(base.getUTCDate() - daysBack);
  return base.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function meetingDateFromTitle(title: string): string | null {
  // Try to pluck an MM-DD-YYYY or MM/DD/YYYY or "Month D, YYYY" pattern
  const numeric = title.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (numeric) {
    const [, m, d, y] = numeric;
    const year = y.length === 2 ? `20${y}` : y;
    const date = new Date(`${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }
  const monthName = title.match(
    /(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/i,
  );
  if (monthName) {
    const date = new Date(`${monthName[1]} ${monthName[2]}, ${monthName[3]}`);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }
  return null;
}

export function groupBy<T, K extends string | number>(
  arr: T[],
  fn: (item: T) => K,
): Record<K, T[]> {
  const out = {} as Record<K, T[]>;
  for (const item of arr) {
    const key = fn(item);
    if (!out[key]) out[key] = [];
    out[key].push(item);
  }
  return out;
}

export function countBy<T, K extends string | number>(
  arr: T[],
  fn: (item: T) => K,
): Record<K, number> {
  const out = {} as Record<K, number>;
  for (const item of arr) {
    const key = fn(item);
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

export function isApproved(e: BriExample): boolean {
  return e.quality_pass && !e.vice_observed && e.safety_flags.length === 0;
}
