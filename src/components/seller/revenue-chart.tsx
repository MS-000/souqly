"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

type Point = { date: string; revenue: number; orders: number };

/** Single-series daily revenue bars with a hover readout. */
export function RevenueChart({ data }: { data: Point[] }) {
  const { t, f } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const total = data.reduce((n, d) => n + d.revenue, 0);
  const shown = hover !== null ? data[hover] : null;
  const label = (iso: string) => f.dayMonth(`${iso}T12:00:00`);

  return (
    <div>
      <div className="mb-4 h-11">
        {shown ? (
          <>
            <p className="text-xs text-muted">{label(shown.date)}</p>
            <p className="text-lg font-extrabold tabular">
              {f.dzd(shown.revenue)} <span className="text-sm font-medium text-muted">· {t("dashboard.chartOrders", { count: shown.orders })}</span>
            </p>
          </>
        ) : (
          <>
            <p className="text-xs text-muted">{t("dashboard.chartTotal")}</p>
            <p className="text-lg font-extrabold tabular">{f.dzd(total)}</p>
          </>
        )}
      </div>
      <div className="flex h-44 items-end gap-1.5" onMouseLeave={() => setHover(null)} role="img" aria-label={t("dashboard.chartAria", { amount: total })} dir="ltr">
        {data.map((d, i) => (
          <button
            key={d.date}
            type="button"
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            className="group flex h-full flex-1 items-end"
            aria-label={`${label(d.date)}: ${f.dzd(d.revenue)}`}
          >
            <span
              className={cn("block w-full rounded-t-[4px] transition-colors", d.revenue === 0 ? "bg-surface-3" : hover === i ? "bg-accent" : "bg-accent/55")}
              style={{ height: d.revenue === 0 ? 3 : `${Math.max(4, (d.revenue / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-subtle" dir="ltr">
        <span>{label(data[0].date)}</span>
        <span>{label(data[Math.floor(data.length / 2)].date)}</span>
        <span>{label(data[data.length - 1].date)}</span>
      </div>
    </div>
  );
}
