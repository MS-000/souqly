"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { buttonClass } from "./button";

/** Prev/next links that preserve the current query string. */
export function Pagination({
  page,
  hasMore,
  basePath,
  params,
}: {
  page: number;
  hasMore: boolean;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const { t } = useI18n();
  if (page <= 1 && !hasMore) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <nav className="mt-10 flex items-center justify-center gap-3" aria-label={t("common.pagination")}>
      {page > 1 ? (
        <Link href={href(page - 1)} className={buttonClass({ variant: "secondary" })}>
          <ChevronLeft className="size-4 rtl:-scale-x-100" /> {t("common.previous")}
        </Link>
      ) : null}
      <span className="text-sm text-muted tabular">{t("common.page", { page })}</span>
      {hasMore ? (
        <Link href={href(page + 1)} className={buttonClass({ variant: "secondary" })}>
          {t("common.next")} <ChevronRight className="size-4 rtl:-scale-x-100" />
        </Link>
      ) : null}
    </nav>
  );
}
