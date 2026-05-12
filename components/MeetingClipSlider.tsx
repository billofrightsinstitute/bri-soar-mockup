"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "@/lib/clsx";

interface MeetingClipSliderProps {
  scrollerRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

/**
 * Horizontal clip rail with arrow controls — stays within the column width
 * (`min-w-0` on a parent) and does not grow the page layout.
 */
export function MeetingClipSlider({
  scrollerRef,
  children,
}: MeetingClipSliderProps) {
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const refresh = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) {
      setCanLeft(false);
      setCanRight(false);
      return;
    }
    const { scrollLeft, clientWidth, scrollWidth } = el;
    setCanLeft(scrollLeft > 4);
    setCanRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, [scrollerRef]);

  useEffect(() => {
    refresh();
    const el = scrollerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(refresh);
    ro.observe(el);
    el.addEventListener("scroll", refresh, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", refresh);
    };
  }, [scrollerRef, refresh, children]);

  const scrollByDir = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(140, Math.floor(el.clientWidth * 0.75));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
    window.setTimeout(refresh, 320);
  };

  return (
    <div className="relative w-full min-w-0 max-w-full">
      <button
        type="button"
        aria-label="Scroll clips left"
        disabled={!canLeft}
        onClick={() => scrollByDir(-1)}
        className={clsx(
          "absolute left-0 top-[38%] z-10 -translate-y-1/2 rounded-full border border-bri-line bg-white/95 p-1.5 text-bri-ink shadow-md backdrop-blur-sm transition hover:bg-bri-bg disabled:pointer-events-none disabled:opacity-30",
        )}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        aria-label="Scroll clips right"
        disabled={!canRight}
        onClick={() => scrollByDir(1)}
        className={clsx(
          "absolute right-0 top-[38%] z-10 -translate-y-1/2 rounded-full border border-bri-line bg-white/95 p-1.5 text-bri-ink shadow-md backdrop-blur-sm transition hover:bg-bri-bg disabled:pointer-events-none disabled:opacity-30",
        )}
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-10 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </div>
  );
}
