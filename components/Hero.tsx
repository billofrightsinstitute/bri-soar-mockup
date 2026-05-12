"use client";

import {
  BookOpen,
  GraduationCap,
  PlayCircle,
  Search,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LocationMap } from "./LocationMap";
import type { BriExample } from "@/lib/types";

export function Hero({ clips }: { clips: BriExample[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const [q, setQ] = useState(initial);

  // Keep input in sync if the URL changes (e.g. nav search submits)
  useEffect(() => {
    setQ(params.get("q") ?? "");
  }, [params]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/", {
      scroll: false,
    });
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-bri-line bg-gradient-to-br from-white via-bri-goldSoft/40 to-bri-blueSoft/60 px-6 py-8 sm:px-10 sm:py-10">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-bri-gold/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-bri-blue/10 blur-3xl" />

      <div className="relative grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_460px]">
        <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-bri-ink sm:text-4xl">
          Civic Virtues in Action —
          <span className="text-bri-blue"> Local Government, Live.</span>
        </h1>

        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-bri-ink/80">
          Short, teacher-vetted clips from real city councils, school boards,
          and public hearings — each one tagged with a{" "}
          <span className="font-semibold text-[#7A5C16]">civic virtue</span> or{" "}
          <span className="font-semibold text-bri-blue">founding principle</span>{" "}
          from the Bill of Rights Institute. Use them as warm-ups, evidence in
          discussion, or anchors for a full lesson — students watch real public
          officials demonstrate the virtues they’re studying.
        </p>

        <form
          onSubmit={submit}
          role="search"
          className="mt-5 flex h-12 w-full max-w-2xl items-center rounded-full border border-bri-line bg-white pl-4 pr-1 shadow-card focus-within:border-bri-blue/60"
        >
          <Search className="h-4 w-4 text-bri-muted" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search clips by topic, meeting, virtue, or principle…"
            className="ml-2 flex-1 bg-transparent text-sm text-bri-ink placeholder:text-bri-muted focus:outline-none"
            aria-label="Search the library"
          />
          <button
            type="submit"
            className="h-10 rounded-full bg-bri-ink px-5 text-sm font-semibold text-white hover:bg-bri-ink/90"
          >
            Search
          </button>
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-lg bg-bri-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-bri-ink/90">
            <PlayCircle className="h-4 w-4" /> How it works
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-bri-line bg-white px-3.5 py-2 text-sm font-medium text-bri-ink hover:bg-bri-bg">
            <BookOpen className="h-4 w-4" /> BRI lesson plans
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-lg border border-bri-line bg-white px-3.5 py-2 text-sm font-medium text-bri-ink hover:bg-bri-bg">
            <GraduationCap className="h-4 w-4" /> Browse approved clips
          </button>
        </div>
        </div>

        <div className="lg:pl-2">
          <LocationMap clips={clips} />
        </div>
      </div>
    </section>
  );
}
