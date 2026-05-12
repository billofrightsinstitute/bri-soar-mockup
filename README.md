# BRI Educator Library — Civic Virtues in Action

Educator-facing **Next.js** mockup for browsing short clips from real local-government meetings. Clips are tagged with **Bill of Rights Institute (BRI)** civic virtues and founding principles, with a meeting detail experience that includes a timeline, transcript alignment, AI-highlighted virtue moments (when APIs are configured), assignment building, and optional pairing with **Government in Practice (GoPo)** units.

This repository is a **prototype / demo**: LMS share flows, some buttons, and certain integrations are intentionally non-functional or mocked.

---

## Features

### Library (home)

- **Hero** with search across topics, meetings, virtues, and principles.
- **Clip cards** (`ClipCard`) linking to `/meeting/[mediaId]?clip=[id]` with thumbnails, duration, location/topic metadata, virtue pills, and optional vice/safety chips.
- **Filters** (sidebar) by dimension, virtue/principle, topic, and more.
- **Saved clips** UI (client-side intent; persistence depends on implementation).

### Meeting / video page (`/meeting/[mediaId]`)

- **YouTube embed** scoped to the selected clip’s start time.
- **Timeline** with BRI clip bands and optional AI virtue spans; zoom and pan; **Fit clips** control; add-to-assignment affordance on BRI segments when assignment mode is active.
- **Thumbnail strip** and **list view** toggle for all BRI segments and AI moments in meeting order.
- **Current clip card** with dimension chip (including civic-virtue **hover explanations**), evidence, student context, **Pair with BRI lesson** (GoPo unit picker), BRI resource links, and audio/transcript links.
- **Full transcript** panel with optional Supadata-sourced transcript and span highlights.
- **Right rail — assignment**: add/remove **BRI clips** (`bri:<clipId>`), **AI virtue spans** (`ai:<spanId>`), and **BRI curriculum resources** (`res:<encoded-uri>`) so multiple AI moments on the same anchor clip don’t collide. Deduped **BRI resources** list for the whole meeting.
- **Assign to students** opens an LMS picker modal (Google Classroom, Canvas, Schoology) — **mock only**; no OAuth or outbound posting.

### GoPo “Pair with BRI lesson”

- Modal to choose **Unit 1** or **Unit 6** with cover art from `/public` (`GoPo-Unit-1.png`, `Unit-6-GoPo.png`), stats line, and essential question. Selection is stored on the card for the session (mock).

### Analysis pipeline (`POST /api/meeting-analysis`)

- Fetches transcript via **Supadata** (when `SUPADATA_API_KEY` is set).
- Optionally calls **OpenAI** to propose virtue spans aligned to the transcript (when `OPEN_AI_API_KEY` is set and transcript exists).
- **In-memory cache** (per server process, versioned) to limit API spend while developing.
- **Fallback**: if keys are missing or transcript fails, returns BRI-clip-derived spans only so the UI still loads.

---

## Tech stack

| Layer | Choice |
|--------|--------|
| Framework | **Next.js** 16 (App Router) |
| UI | **React** 19, **Tailwind CSS** 3 |
| Icons | **lucide-react** |
| Maps | **d3-geo**, **topojson-client** (e.g. `LocationMap`) |
| Language | **TypeScript** (strict) |

---

## Prerequisites

- **Node.js** 20+ (recommended; match your deployment target).
- **npm** (or `pnpm` / `yarn` if you adapt commands).

---

## Getting started

```bash
cd bri-educator
npm install
```

Create **`bri-educator/.env.local`** in the project root with the variables from [Environment variables](#environment-variables), then:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm start
```

---

## Environment variables

Define these in **`.env.local`** at the project root (never commit this file).

| Variable | Required | Purpose |
|----------|----------|---------|
| `SUPADATA_API_KEY` | No* | Supadata API: full meeting transcript for analysis route. Without it, the app uses fallback transcript + BRI-only spans. |
| `OPEN_AI_API_KEY` | No | OpenAI: AI virtue span detection over transcript. Without it (or without transcript), AI spans are not generated beyond fallbacks. |

\*The meeting page remains usable without keys; analysis features degrade gracefully.

**Security**

- Do not commit `.env.local` or paste keys into issues or READMEs.
- `.gitignore` includes `.env.local` and `.env*.local`.
- If a key was ever exposed, **rotate** it in the provider dashboard.

---

## npm scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Next.js dev server (Turbopack / dev as configured by Next 16). |
| `npm run build` | Production build. |
| `npm start` | Serve the production build. |
| `npm run lint` | `next lint`. |

---

## Project structure (high level)

```
app/
  layout.tsx              # Root layout, font, TopNav
  page.tsx                # Library home
  meeting/[mediaId]/
    page.tsx              # Meeting shell → MeetingView
  api/meeting-analysis/
    route.ts              # Transcript + OpenAI analysis + cache
components/               # Feature UI (MeetingView, Timeline, ClipCard, modals, …)
lib/
  api.ts                  # Citizen Portal public BRI examples fetch
  types.ts                # BriExample, BriResourceRef, …
  analysis.ts             # VirtueSpan, MeetingAnalysis
  assignmentKeys.ts       # bri: / ai: / res: key helpers
  gopoUnits.ts            # GoPo unit metadata for lesson pairing modal
  bri.ts                  # Labels, time helpers, virtue explanations, …
public/                   # Static assets (logos, GoPo covers, …)
```

---

## Data source

Clip metadata comes from the **Citizen Portal** public API:

`https://bri-citizen-portal-admin-dashboard.vercel.app/api/public/bri-examples`

Home and meeting pages use `fetch()` with **`revalidate: 300`** (ISR-style revalidation every 5 minutes). If that endpoint fails, the app throws at build/request time for those pages — ensure network access in CI when running `next build`.

---

## Routing

| URL | Description |
|-----|-------------|
| `/` | Educator library grid + hero. |
| `/meeting/[mediaId]` | Meeting player; optional `?clip=[numericId]` selects initial BRI clip. |

`mediaId` and `clip` id must exist in the fetched examples or the meeting page returns **404**.

---

## Assignment model (quick reference)

Items in the right-rail assignment list are keyed as:

- `bri:<clipId>` — whole BRI clip row.
- `ai:<spanId>` — one AI-detected virtue span (distinct from other spans on the same clip).
- `res:<uri>` — one BRI resource link (deduped by URI across the meeting).

This avoids treating “same anchor clip” as one slot when multiple AI moments exist.

---

## Design notes

- Brand and UX patterns are aligned with the internal **TEACHER_MOCKUP** spec where applicable (`TEACHER_MOCKUP.md` in the parent mockup folder, if present).
- **Civic virtue** badges use native `title` tooltips with short definitions from `lib/bri.ts` (`civicVirtueExplanation`).

---

## Troubleshooting

| Issue | Things to check |
|-------|-----------------|
| Meeting analysis empty / only BRI spans | `SUPADATA_API_KEY`, video URL, Supadata quota; server logs for `/api/meeting-analysis`. |
| No AI dashed spans | `OPEN_AI_API_KEY`, non-empty transcript, OpenAI errors in logs. |
| `next build` fails on fetch | CI must allow outbound fetch to the Citizen Portal API, or provide a build-time data strategy. |
| GoPo images broken | Add `GoPo-Unit-1.png` and `Unit-6-GoPo.png` under `public/`. |

---

## Contributing / handoff

1. Keep secrets in `.env.local` only.
2. Prefer small, focused PRs; match existing TypeScript and Tailwind patterns.
3. Bump `CACHE_VERSION` in `app/api/meeting-analysis/route.ts` when changing prompts or span logic so dev caches invalidate.

---

## Disclaimer

This application is a **demonstration** for educator workflows. It is not a production BRI product unless separately hardened (auth, privacy, FERPA/COPPA review, rate limits, monitoring, and official curriculum links).
