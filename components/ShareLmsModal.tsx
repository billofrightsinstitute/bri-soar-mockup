"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import clsx from "@/lib/clsx";

export type LmsChoice = "google_classroom" | "canvas" | "schoology";

const LMS_OPTIONS: {
  id: LmsChoice;
  name: string;
  subtitle: string;
}[] = [
  {
    id: "google_classroom",
    name: "Google Classroom",
    subtitle: "Assignment or announcement with this clip link",
  },
  {
    id: "canvas",
    name: "Canvas",
    subtitle: "Instructure Canvas — modules, assignments, or pages",
  },
  {
    id: "schoology",
    name: "Schoology",
    subtitle: "Materials, updates, or linked media",
  },
];

export function ShareLmsModal({
  open,
  onClose,
  contextTitle,
  shareUrl,
}: {
  open: boolean;
  onClose: () => void;
  /** e.g. meeting + topic for context above the LMS list */
  contextTitle?: string;
  /** Page URL to surface in the mock (copy / LMS handoff) */
  shareUrl?: string;
}) {
  const [selected, setSelected] = useState<LmsChoice | null>(null);

  useEffect(() => {
    if (!open) setSelected(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
        aria-label="Close share dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-lms-title"
        className="relative z-[101] w-full max-w-md rounded-xl border border-bri-line bg-white p-5 shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="share-lms-title"
              className="text-lg font-bold tracking-tight text-bri-ink"
            >
              Assign with your LMS
            </h2>
            <p className="mt-1 text-xs text-bri-muted">
              Pick where to send this meeting link for students. OAuth and roster
              sync would connect here in a full release.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-bri-muted hover:bg-bri-bg hover:text-bri-ink"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {contextTitle ? (
          <p className="mt-3 rounded-md border border-bri-line bg-bri-bg/70 px-3 py-2 text-xs font-medium text-bri-ink">
            {contextTitle}
          </p>
        ) : null}

        {shareUrl ? (
          <p className="mt-2 truncate font-mono text-[10px] text-bri-muted" title={shareUrl}>
            {shareUrl}
          </p>
        ) : null}

        <ul className="mt-4 space-y-2">
          {LMS_OPTIONS.map((opt) => {
            const isSel = selected === opt.id;
            return (
              <li key={opt.id}>
                <button
                  type="button"
                  onClick={() => setSelected(opt.id)}
                  className={clsx(
                    "flex w-full flex-col rounded-lg border px-3 py-2.5 text-left transition",
                    isSel
                      ? "border-bri-blue bg-bri-blueSoft ring-1 ring-bri-blue/30"
                      : "border-bri-line bg-white hover:border-bri-blue/35 hover:bg-bri-bg/60",
                  )}
                >
                  <span className="text-sm font-semibold text-bri-ink">{opt.name}</span>
                  <span className="mt-0.5 text-[11px] text-bri-muted">{opt.subtitle}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-bri-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-bri-line bg-white px-3 py-2 text-xs font-semibold text-bri-ink hover:bg-bri-bg"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selected}
            onClick={onClose}
            className="rounded-lg bg-bri-ink px-3 py-2 text-xs font-semibold text-white hover:bg-bri-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue with{" "}
            {selected
              ? LMS_OPTIONS.find((o) => o.id === selected)?.name ?? "LMS"
              : "LMS"}
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-bri-muted">
          Mockup: no data is sent. Production would open the selected LMS or OAuth
          flow.
        </p>
      </div>
    </div>
  );
}
