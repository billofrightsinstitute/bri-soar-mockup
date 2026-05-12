"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import clsx from "@/lib/clsx";

// Mock: pre-seed a few clips as already "saved" so the demo shows the heart
// in both states. Spread evenly using a stable per-id rule.
const isPreSaved = (id: number) => id % 4 === 0 || id % 7 === 3;

export function SaveButton({ clipId }: { clipId: number }) {
  const [saved, setSaved] = useState(() => isPreSaved(clipId));
  return (
    <button
      type="button"
      aria-label={saved ? "Remove from lesson" : "Save to lesson"}
      aria-pressed={saved}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setSaved((v) => !v);
      }}
      data-clip-id={clipId}
      className={clsx(
        "absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 shadow transition",
        saved
          ? "text-bri-vice opacity-100"
          : "text-bri-muted opacity-0 group-hover:opacity-100 hover:text-bri-vice",
      )}
    >
      <Heart className={clsx("h-4 w-4", saved && "fill-current")} />
    </button>
  );
}
