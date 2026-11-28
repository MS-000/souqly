"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useI18n } from "@/i18n/client";
import type { TKey } from "@/i18n/translator";
import { categoryName } from "@/lib/categories";
import type { Category } from "@/types";

const SORTS: { value: string; label: TKey }[] = [
  { value: "recent", label: "market.sortRecent" },
  { value: "popular", label: "market.sortPopular" },
  { value: "rating", label: "market.sortRating" },
  { value: "price_asc", label: "market.sortPriceAsc" },
  { value: "price_desc", label: "market.sortPriceDesc" },
];

/** Filter controls that write to the URL, so results stay server-rendered and shareable. */
export function ProductFilters({ categories, showCategory = true }: { categories: Category[]; showCategory?: boolean }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(params.get("minPrice") ?? "");
  const [max, setMax] = useState(params.get("maxPrice") ?? "");

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const priceForm = (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        update({ minPrice: min, maxPrice: max });
        setOpen(false);
      }}
    >
      <label className="flex-1 text-xs font-semibold text-muted">
        {t("market.priceMin")}
        <Input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} className="mt-1 h-10" placeholder="0" />
      </label>
      <label className="flex-1 text-xs font-semibold text-muted">
        {t("market.priceMax")}
        <Input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} className="mt-1 h-10" placeholder="∞" />
      </label>
      <Button type="submit" variant="secondary" className="h-10">
        {t("common.ok")}
      </Button>
    </form>
  );

  const hasFilters = params.get("minPrice") || params.get("maxPrice") || params.get("category");

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={params.get("sort") ?? "recent"} onChange={(e) => update({ sort: e.target.value })} className="h-10 w-48" aria-label={t("market.sort")}>
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {t(s.label)}
          </option>
        ))}
      </Select>
      {showCategory ? (
        <Select value={params.get("category") ?? ""} onChange={(e) => update({ category: e.target.value })} className="hidden h-10 w-48 sm:block" aria-label={t("market.category")}>
          <option value="">{t("market.allCategories")}</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>
              {categoryName(c, locale)}
            </option>
          ))}
        </Select>
      ) : null}
      <Button variant="outline" onClick={() => setOpen(true)} className="h-10">
        <SlidersHorizontal className="size-4" /> {t("market.price")}
      </Button>
      {hasFilters ? (
        <Button variant="ghost" className="h-10" onClick={() => update({ minPrice: null, maxPrice: null, category: null })}>
          {t("common.reset")}
        </Button>
      ) : null}
      <Modal open={open} onClose={() => setOpen(false)} title={t("market.filterPrice")}>
        <div className="space-y-5 p-5">
          {showCategory ? (
            <label className="block text-xs font-semibold text-muted sm:hidden">
              {t("market.category")}
              <Select value={params.get("category") ?? ""} onChange={(e) => update({ category: e.target.value })} className="mt-1">
                <option value="">{t("market.allCategories")}</option>
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {categoryName(c, locale)}
                  </option>
                ))}
              </Select>
            </label>
          ) : null}
          {priceForm}
        </div>
      </Modal>
    </div>
  );
}
