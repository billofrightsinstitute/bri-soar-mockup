import { NextResponse } from "next/server";
import type {
  KnownClipInput,
  MeetingAnalysis,
  TranscriptChunk,
  VirtueSpan,
} from "@/lib/analysis";

export const runtime = "nodejs";
// We do our own in-memory cache; never let the framework cache the response.
export const dynamic = "force-dynamic";

interface RequestBody {
  url: string;
  clips?: KnownClipInput[];
}

// In-memory cache keyed by YouTube video id. Survives across requests in the
// same Node process but resets on restart — good enough for a mockup so we
// don't burn through Supadata / OpenAI credits while iterating.
const cache = new Map<string, MeetingAnalysis>();
// Bump this any time the OpenAI prompt or post-processing changes so the
// cached responses get regenerated.
const CACHE_VERSION = "v3";

export async function POST(req: Request) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const { url, clips = [] } = body;
  if (!url || typeof url !== "string") {
    return NextResponse.json({ error: "url_required" }, { status: 400 });
  }

  const videoId = extractYoutubeId(url);
  const cacheKey = `${CACHE_VERSION}:${videoId || url}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, source: "cache" });
  }

  const supaKey = process.env.SUPADATA_API_KEY;
  const openaiKey = process.env.OPEN_AI_API_KEY;

  // Bare-minimum fallback so the page still works without external services.
  // We intentionally do NOT cache fallback responses so transient errors can
  // be retried on the next request.
  if (!supaKey) {
    const result: MeetingAnalysis = {
      transcript: [],
      spans: briClipsAsSpans(clips),
      source: "fallback",
      notes: "SUPADATA_API_KEY missing — falling back to BRI clips only.",
    };
    return NextResponse.json(result);
  }

  let transcript: TranscriptChunk[] = [];
  try {
    transcript = await fetchSupadataTranscript(url, supaKey);
  } catch (err) {
    const result: MeetingAnalysis = {
      transcript: [],
      spans: briClipsAsSpans(clips),
      source: "fallback",
      notes: `Transcript fetch failed: ${(err as Error).message}`,
    };
    return NextResponse.json(result);
  }

  // Length of the transcript in seconds — used to clamp AI-generated spans.
  const lastChunk = transcript[transcript.length - 1];
  const maxSec = lastChunk ? (lastChunk.offset + lastChunk.duration) / 1000 : 0;

  let aiSpans: VirtueSpan[] = [];
  if (openaiKey && transcript.length > 0) {
    try {
      aiSpans = await alignWithVirtues(transcript, clips, openaiKey);
      aiSpans = sanitizeSpans(aiSpans, maxSec);
    } catch (err) {
      aiSpans = [];
      console.warn("OpenAI alignment failed:", (err as Error).message);
    }
  }

  const spans = mergeSpans(briClipsAsSpans(clips), aiSpans);
  const result: MeetingAnalysis = {
    transcript,
    spans,
    source: "live",
  };
  cache.set(cacheKey, result);
  return NextResponse.json(result);
}

function sanitizeSpans(spans: VirtueSpan[], maxSec: number): VirtueSpan[] {
  const limit = maxSec > 0 ? maxSec + 5 : Number.POSITIVE_INFINITY;
  return spans.flatMap((s) => {
    if (typeof s.start_sec !== "number" || typeof s.end_sec !== "number") return [];
    let start = s.start_sec;
    let end = s.end_sec;
    // Model occasionally returns transcript offsets in ms while field is named *_sec.
    if (
      s.source === "ai" &&
      maxSec > 0 &&
      start > maxSec * 12 &&
      start > 45_000
    ) {
      start /= 1000;
      end /= 1000;
    }
    start = Math.max(0, Math.min(start, limit));
    end = Math.max(start + 1, Math.min(end, limit));
    // Reject implausibly tiny ranges (<3s) or ranges that exceed transcript.
    if (end - start < 3) return [];
    if (start > limit - 1) return [];
    return [{ ...s, start_sec: start, end_sec: end }];
  });
}

function briClipsAsSpans(clips: KnownClipInput[]): VirtueSpan[] {
  return clips.map((c) => ({
    id: `bri-${c.id}`,
    source: "bri" as const,
    start_sec: c.start_sec,
    end_sec: c.end_sec,
    virtue: c.virtue,
    label: c.label,
    dimension: c.dimension,
    reason: "Teacher-vetted BRI example.",
    evidence_quote: c.evidence_quote,
    clip_id: c.id,
  }));
}

/** Drop AI spans that overlap too much with existing BRI spans. */
function mergeSpans(briSpans: VirtueSpan[], aiSpans: VirtueSpan[]): VirtueSpan[] {
  const filtered = aiSpans.filter((ai) => {
    return !briSpans.some((b) => overlap(ai, b) > 0.5);
  });
  return [...briSpans, ...filtered].sort((a, b) => a.start_sec - b.start_sec);
}

function overlap(a: { start_sec: number; end_sec: number }, b: { start_sec: number; end_sec: number }) {
  const start = Math.max(a.start_sec, b.start_sec);
  const end = Math.min(a.end_sec, b.end_sec);
  const inter = Math.max(0, end - start);
  const aLen = a.end_sec - a.start_sec;
  return aLen > 0 ? inter / aLen : 0;
}

async function fetchSupadataTranscript(
  url: string,
  apiKey: string,
): Promise<TranscriptChunk[]> {
  const apiUrl = `https://api.supadata.ai/v1/transcript?url=${encodeURIComponent(
    url,
  )}&lang=en&text=false`;

  // Retry transient upstream errors a couple of times before giving up.
  let lastErr: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 800 * attempt));
    try {
      const res = await fetch(apiUrl, {
        headers: { "x-api-key": apiKey },
        cache: "no-store",
      });
      if (res.status === 202) {
        const { jobId } = (await res.json()) as { jobId: string };
        return pollSupadataJob(jobId, apiKey);
      }
      if (!res.ok) {
        // 5xx → retry; 4xx → fail fast
        if (res.status >= 500) {
          lastErr = new Error(`Supadata responded ${res.status}`);
          continue;
        }
        throw new Error(`Supadata responded ${res.status}`);
      }
      const data = (await res.json()) as { content: TranscriptChunk[] | string };
      if (Array.isArray(data.content)) return data.content;
      return [];
    } catch (err) {
      lastErr = err as Error;
    }
  }
  throw lastErr ?? new Error("Supadata fetch failed");
}

async function pollSupadataJob(
  jobId: string,
  apiKey: string,
): Promise<TranscriptChunk[]> {
  const max = 60; // ~2 minutes (60 × 2s)
  for (let attempt = 0; attempt < max; attempt++) {
    await new Promise((r) => setTimeout(r, 2000));
    const res = await fetch(
      `https://api.supadata.ai/v1/transcript/${jobId}`,
      { headers: { "x-api-key": apiKey }, cache: "no-store" },
    );
    if (!res.ok) continue;
    const data = (await res.json()) as {
      status?: string;
      content?: TranscriptChunk[];
    };
    if (Array.isArray(data.content)) return data.content;
    if (data.status === "failed") throw new Error("Supadata job failed");
  }
  throw new Error("Supadata job timed out");
}

const SYSTEM_PROMPT = `You analyze local-government meeting transcripts and tag spans that demonstrate the Bill of Rights Institute's civic virtues or founding principles. Be selective: only tag genuine, classroom-worthy moments.

CIVIC VIRTUES (use key on the left):
- respect: hearing others out, equal access to participation, decorum
- integrity: honesty, ethics, recusal from conflicts of interest
- prudence: practical wisdom, weighing trade-offs, deliberation
- responsibility: accepting accountability, fulfilling public duties
- humility: acknowledging limits, deferring, admitting error
- courage: speaking up on unpopular positions, defending principles
- justice: fairness, due process, impartiality
- moderation: balance, restraint, compromise
- perseverance: sticking with hard problems, follow-through
- contribution: service, mentorship, civic engagement

FOUNDING PRINCIPLES (use these when more applicable, dimension="founding_principle"):
- consent_governed, equality, justice_fp, liberty, limited_government,
  natural_rights, popular_sovereignty, rule_of_law

OUTPUT REQUIREMENTS:
Return STRICT JSON of the form:
{
  "spans": [
    {
      "start_sec": number,    // start time in seconds (from transcript offset/1000)
      "end_sec": number,      // end time in seconds
      "virtue": string,       // e.g. "respect" or "rule_of_law"
      "label": string,        // human display, e.g. "Respect" or "Rule of Law"
      "dimension": "civic_virtue" | "founding_principle",
      "reason": string,       // ONE plain sentence, ≤25 words
      "evidence_quote": string // verbatim snippet (≤25 words) from the transcript
    }
  ]
}

CONSTRAINTS:
- Each span 20–180 seconds; do NOT exceed the transcript length.
- Return 4–10 spans total; only high-quality moments.
- DO NOT repeat spans that are already covered by the supplied "known_clips" (the user supplies start/end seconds — keep at least 10s away from those ranges).
- Use real timestamps derived from the transcript chunks.
- "evidence_quote" must appear verbatim in the transcript.`;

interface OpenAiChoice {
  message: { content: string };
}
interface OpenAiResponse {
  choices?: OpenAiChoice[];
  error?: { message?: string };
}

async function alignWithVirtues(
  transcript: TranscriptChunk[],
  knownClips: KnownClipInput[],
  apiKey: string,
): Promise<VirtueSpan[]> {
  // Merge transcript chunks into ~25 second segments so the prompt is compact
  // while still preserving timing information.
  const segments = mergeChunks(transcript, 25_000);
  // IMPORTANT: feed timestamps as plain integer seconds (not mm:ss) so the
  // model echoes them back as numeric `start_sec`/`end_sec`.
  const lines = segments.map(
    (s) =>
      `[${Math.round(s.start_sec)}s–${Math.round(s.end_sec)}s] ${s.text.replace(/\s+/g, " ").trim()}`,
  );
  const knownLines = knownClips.map(
    (c) =>
      `- ${Math.round(c.start_sec)}s–${Math.round(c.end_sec)}s (${c.label}): "${c.evidence_quote.slice(0, 120)}"`,
  );

  const userPrompt = [
    `Known clips already covered (do not duplicate; stay ≥10s away from these ranges):`,
    knownLines.length ? knownLines.join("\n") : "(none)",
    "",
    `Transcript (each line is [start_sec–end_sec] followed by text). Use these exact start_sec values when emitting spans.`,
    lines.join("\n"),
  ].join("\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as OpenAiResponse;
  const raw = data.choices?.[0]?.message?.content ?? "{}";
  let parsed: { spans?: Array<Partial<VirtueSpan>> } = {};
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  return (parsed.spans ?? []).flatMap<VirtueSpan>((s, i) => {
    if (
      typeof s.start_sec !== "number" ||
      typeof s.end_sec !== "number" ||
      !s.virtue ||
      !s.label ||
      !s.dimension
    ) {
      return [];
    }
    return [
      {
        id: `ai-${i}-${Math.round(s.start_sec)}`,
        source: "ai",
        start_sec: s.start_sec,
        end_sec: s.end_sec,
        virtue: s.virtue,
        label: s.label,
        dimension: s.dimension,
        reason: s.reason ?? "",
        evidence_quote: s.evidence_quote ?? "",
      },
    ];
  });
}

function mergeChunks(
  chunks: TranscriptChunk[],
  targetDurationMs: number,
): { start_sec: number; end_sec: number; text: string }[] {
  const out: { start_sec: number; end_sec: number; text: string }[] = [];
  let buf: TranscriptChunk[] = [];
  let bufStart = 0;
  for (const c of chunks) {
    if (buf.length === 0) bufStart = c.offset;
    buf.push(c);
    const span = c.offset + c.duration - bufStart;
    if (span >= targetDurationMs) {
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

function extractYoutubeId(raw: string): string {
  if (!raw) return raw;
  const v = raw.match(/[?&]v=([A-Za-z0-9_-]{11})(?:[&#]|$)/);
  if (v) return v[1];
  const short = raw.match(/youtu\.be\/([A-Za-z0-9_-]{11})/);
  if (short) return short[1];
  const embed = raw.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{11})/);
  if (embed) return embed[1];
  const trailing = raw.match(/[A-Za-z0-9_-]{11}$/);
  return trailing ? trailing[0] : raw;
}
