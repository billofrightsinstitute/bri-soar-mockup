import clsx from "@/lib/clsx";
import type { BriDimension } from "@/lib/types";

interface ChipProps {
  children: React.ReactNode;
  variant?: "neutral" | "virtue" | "principle" | "approved" | "vice" | "safety";
  size?: "sm" | "xs";
  icon?: React.ReactNode;
  className?: string;
  /** Native tooltip (e.g. virtue definition on hover). */
  title?: string;
}

export function Chip({
  children,
  variant = "neutral",
  size = "sm",
  icon,
  className,
  title,
}: ChipProps) {
  const variantClasses: Record<NonNullable<ChipProps["variant"]>, string> = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    virtue: "bg-bri-goldSoft text-[#7A5C16] border-[#E8D293]",
    principle: "bg-bri-blueSoft text-bri-blue border-[#B8CCE1]",
    approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
    vice: "bg-red-50 text-red-700 border-red-200",
    safety: "bg-amber-50 text-amber-800 border-amber-200",
  };
  const sizeClasses = size === "xs" ? "text-[10px] px-1.5 py-0.5" : "text-xs px-2 py-0.5";
  return (
    <span
      title={title}
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border font-medium uppercase tracking-wide",
        variantClasses[variant],
        sizeClasses,
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function DimensionChip({
  dimension,
  label,
  size = "sm",
  title,
}: {
  dimension: BriDimension;
  label: string;
  size?: "sm" | "xs";
  title?: string;
}) {
  return (
    <Chip
      variant={dimension === "civic_virtue" ? "virtue" : "principle"}
      size={size}
      title={title}
    >
      <span className="opacity-70 mr-0.5">
        {dimension === "civic_virtue" ? "Virtue" : "Principle"}
      </span>
      <span className="opacity-50">·</span>
      <span>{label}</span>
    </Chip>
  );
}
