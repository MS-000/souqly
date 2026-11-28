import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { Page } from "@/components/layout/page";
import { CategoryIcon } from "@/components/commerce/category-icon";
import { ProductGrid } from "@/components/commerce/product-card";
import { ProductFilters } from "@/components/commerce/product-filters";
import { ShopCard } from "@/components/commerce/shop-card";
import { SearchBar } from "@/components/search/search-bar";
import { PostTile } from "@/components/social/post-grid";
import { UserRow } from "@/components/social/user-row";
import { EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { Tabs } from "@/components/ui/tabs";
import { getCurrentUser } from "@/lib/auth/session";
import { clampInt } from "@/lib/utils";
import { categoryName } from "@/lib/categories";
import { productQuerySchema } from "@/lib/validation";
import { titled } from "@/i18n/metadata";
import type { I18n } from "@/i18n/translator";
import { getI18n } from "@/i18n/server";
import { listCategories, listProducts, listShops } from "@/server/services/catalog.service";
import { searchPosts } from "@/server/services/post.service";
import { searchCategories, searchUsers } from "@/server/services/search.service";
import { followedIds } from "@/server/services/user.service";

export const generateMetadata = titled("meta.search");

type SP = Record<string, string | undefined>;
const TYPES = ["products", "shops", "users", "posts"] as const;

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const type = (TYPES as readonly string[]).includes(sp.type ?? "") ? (sp.type as (typeof TYPES)[number]) : "products";
  const page = clampInt(sp.page, 1, 1, 200);
  const [viewer, { t, locale }] = await Promise.all([getCurrentUser(), getI18n()]);

  const tabHref = (t: string) => `/search?q=${encodeURIComponent(q)}&type=${t}`;
  const tabs = [
    { value: "products", label: t("search.products"), href: tabHref("products") },
    { value: "shops", label: t("search.shops"), href: tabHref("shops") },
    { value: "users", label: t("search.users"), href: tabHref("users") },
    { value: "posts", label: t("search.posts"), href: tabHref("posts") },
  ];

  let body: React.ReactNode = null;
  let pagination: { hasMore: boolean } | null = null;

  if (q) {
    if (type === "products") {
      const [categories, matchingCategories, res] = await Promise.all([
        listCategories(),
        searchCategories(q),
        listProducts(productQuerySchema.parse({ ...sp, q, limit: 24, sort: sp.sort ?? "popular" })),
      ]);
      pagination = res;
      body = (
        <>
          {matchingCategories.length ? (
            <div className="mb-5 flex flex-wrap gap-2">
              {matchingCategories.map((c) => (
                <Link key={c._id} href={`/market?category=${c.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:border-line-strong">
                  <CategoryIcon name={c.icon} className="size-4 text-accent" /> {categoryName(c, locale)}
                </Link>
              ))}
            </div>
          ) : null}
          <div className="mb-6">
            <Suspense>
              <ProductFilters categories={categories} />
            </Suspense>
          </div>
          {res.items.length ? <ProductGrid products={res.items} /> : <NoResults q={q} t={t} />}
        </>
      );
    } else if (type === "shops") {
      const res = await listShops({ q, page, limit: 24 });
      pagination = res;
      body = res.items.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {res.items.map((s) => (
            <ShopCard key={s._id} shop={s} />
          ))}
        </div>
      ) : (
        <NoResults q={q} t={t} />
      );
    } else if (type === "users") {
      const res = await searchUsers(q, page);
      const followed = await followedIds(viewer?.id, res.items.map((u) => u._id));
      pagination = res;
      body = res.items.length ? (
        <div className="card max-w-2xl divide-y divide-line">
          {res.items.map((u) => (
            <div key={u._id} className="p-4">
              <UserRow user={u} followersCount={u.followersCount} following={followed.has(u._id)} />
            </div>
          ))}
        </div>
      ) : (
        <NoResults q={q} t={t} />
      );
    } else {
      const res = await searchPosts(q, viewer?.id, page);
      pagination = res;
      body = res.items.length ? (
        <div className="grid grid-cols-3 gap-1 sm:gap-2 lg:grid-cols-5">
          {res.items.map((p) => (
            <PostTile key={p._id} post={p} />
          ))}
        </div>
      ) : (
        <NoResults q={q} t={t} />
      );
    }
  }

  return (
    <Page title={t("meta.search")} width="xl">
      <SearchBar defaultValue={q} autoFocus={!q} className="mb-4 max-w-2xl" />
      {q ? (
        <>
          <Tabs tabs={tabs} value={type} className="mb-6" />
          {body}
          {pagination ? <Pagination page={page} hasMore={pagination.hasMore} basePath="/search" params={{ ...sp, q, type }} /> : null}
        </>
      ) : (
        <EmptyState title={t("search.whatTitle")} description={t("search.whatDesc")} />
      )}
    </Page>
  );
}

function NoResults({ q, t }: { q: string; t: I18n["t"] }) {
  return <EmptyState icon={<SearchX className="size-6" />} title={t("search.noResults", { q })} description={t("search.noResultsDesc")} />;
}
