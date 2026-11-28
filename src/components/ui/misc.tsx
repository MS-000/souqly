"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { discountPercent } from "@/lib/format";
import type { StatusTone } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const TONES: Record<StatusTone, string> = {
  neutral: "bg-surface-3 text-muted",
  info: "bg-info/12 text-info",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger",
};

export function Badge({ tone = "neutral", children, className }: { tone?: StatusTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold", TONES[tone], className)}>
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-surface-2", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon ? <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-muted">{icon}</div> : null}
      <h3 className="text-base font-bold">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Price({
  price,
  compareAt,
  size = "md",
  className,
}: {
  price: number;
  compareAt?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { f } = useI18n();
  const off = discountPercent(price, compareAt);
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className={cn("tabular font-extrabold", size === "lg" ? "text-2xl" : size === "md" ? "text-[15px]" : "text-sm")}>
        {f.dzd(price)}
      </span>
      {off > 0 ? (
        <>
          <span className={cn("tabular text-subtle line-through", size === "lg" ? "text-base" : "text-xs")}>{f.dzd(compareAt!)}</span>
          {size === "lg" ? <Badge tone="danger">-{off}%</Badge> : null}
        </>
      ) : null}
    </div>
  );
}

export function Stars({ value, count, size = 14, className }: { value: number; count?: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] text-muted", className)}>
      <span className="inline-flex" dir="ltr">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            style={{ width: size, height: size }}
            className={i <= Math.round(value) ? "fill-warning text-warning" : "fill-surface-3 text-surface-3"}
          />
        ))}
      </span>
      {count !== undefined ? <span className="tabular">{value > 0 ? value.toFixed(1) : "—"} ({count})</span> : null}
    </span>
  );
}

export function SectionHeader({ title, href, linkLabel, className }: { title: string; href?: string; linkLabel?: string; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("mb-3 flex items-end justify-between gap-4", className)}>
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      {href ? (
        <Link href={href} className="text-[13px] font-semibold text-muted hover:text-fg">
          {linkLabel ?? t("common.seeAll")}
        </Link>
      ) : null}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
