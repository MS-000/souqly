import { Suspense } from "react";
import { PackageSearch } from "lucide-react";
import { Page } from "@/components/layout/page";
import { ProductGrid } from "@/components/commerce/product-card";
import { ProductFilters } from "@/components/commerce/product-filters";
import { SearchBar } from "@/components/search/search-bar";
import { EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { Chips } from "@/components/ui/tabs";
import { categoryName } from "@/lib/categories";
import { productQuerySchema } from "@/lib/validation";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";
import { listCategories, listProducts } from "@/server/services/catalog.service";

export const generateMetadata = titled("meta.market");

type SP = Record<string, string | undefined>;

export default async function MarketPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const query = productQuerySchema.parse({ ...sp, limit: 24 });
  const [categories, result, { t, locale }] = await Promise.all([listCategories(), listProducts(query), getI18n()]);
  const active = categories.find((c) => c.slug === query.category);

  const chipHref = (slug: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (v && k !== "category" && k !== "page") q.set(k, v);
    if (slug) q.set("category", slug);
    const s = q.toString();
    return s ? `/market?${s}` : "/market";
  };

  return (
    <Page title={t("meta.market")} width="xl">
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="hidden text-2xl font-extrabold tracking-tight md:block">{active ? categoryName(active, locale) : t("market.allProducts")}</h1>
          <p className="text-sm text-muted tabular">{t("market.count", { count: result.total })}</p>
        </div>
        <SearchBar className="w-full md:max-w-sm" />
      </div>

      <Chips
        className="-mx-4 mb-4 px-4 md:mx-0 md:px-0"
        value={query.category ?? ""}
        items={[{ value: "", label: t("market.all"), href: chipHref("") }, ...categories.map((c) => ({ value: c.slug, label: categoryName(c, locale), href: chipHref(c.slug) }))]}
      />
      <div className="mb-6">
        <Suspense>
          <ProductFilters categories={categories} showCategory={false} />
        </Suspense>
      </div>

      {result.items.length ? (
        <ProductGrid products={result.items} className="lg:grid-cols-5" />
      ) : (
        <EmptyState icon={<PackageSearch className="size-6" />} title={t("market.emptyTitle")} description={t("market.emptyDesc")} />
      )}
      <Pagination page={result.page} hasMore={result.hasMore} basePath="/market" params={sp} />
    </Page>
  );
}
