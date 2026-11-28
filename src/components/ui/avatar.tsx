/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

const PALETTE = ["#2bd17e", "#5aa9ff", "#f5b544", "#f2545b", "#b18cff", "#3dd6d0"];

export function Avatar({
  src,
  name,
  size = 40,
  className,
  rounded = "full",
}: {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
  rounded?: "full" | "xl";
}) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  const color = PALETTE[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % PALETTE.length];
  const shape = rounded === "full" ? "rounded-full" : "rounded-xl";
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        loading="lazy"
        className={cn("shrink-0 bg-surface-3 object-cover", shape, className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-label={name}
      className={cn("inline-flex shrink-0 items-center justify-center font-bold text-bg", shape, className)}
      style={{ width: size, height: size, background: color, fontSize: Math.max(10, size * 0.38) }}
    >
      {initials || "?"}
    </span>
  );
}
