import Link from "next/link";
import { Page } from "@/components/layout/page";
import { CategoryIcon } from "@/components/commerce/category-icon";
import { ProductRow } from "@/components/commerce/product-card";
import { ShopCard } from "@/components/commerce/shop-card";
import { SearchBar } from "@/components/search/search-bar";
import { PostTile } from "@/components/social/post-grid";
import { UserRow } from "@/components/social/user-row";
import { SectionHeader } from "@/components/ui/misc";
import { getCurrentUser } from "@/lib/auth/session";
import { categoryName } from "@/lib/categories";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";
import { dealProducts, listCategories, listShops, trendingProducts } from "@/server/services/catalog.service";
import { getFeed, trendingHashtags } from "@/server/services/post.service";
import { suggestedUsers } from "@/server/services/user.service";

export const generateMetadata = titled("meta.discover");
export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const [user, { t, locale }] = await Promise.all([getCurrentUser(), getI18n()]);
  const [categories, tags, shops, trending, deals, posts, people] = await Promise.all([
    listCategories(),
    trendingHashtags(10),
    listShops({ limit: 8 }),
    trendingProducts(10),
    dealProducts(10),
    getFeed({ viewerId: user?.id, tab: "foryou", page: 1, limit: 12 }),
    suggestedUsers(user?.id, 6),
  ]);

  return (
    <Page title={t("meta.discover")} width="xl">
      <SearchBar className="mb-6 max-w-2xl" />

      {tags.length ? (
        <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {tags.map((t) => (
            <Link
              key={t.tag}
              href={`/search?q=${encodeURIComponent(`#${t.tag}`)}&type=posts`}
              className="shrink-0 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-muted hover:border-line-strong hover:text-fg"
            >
              #{t.tag}
            </Link>
          ))}
        </div>
      ) : null}

      <section className="mb-10">
        <SectionHeader title={t("discover.categories")} href="/market" />
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {categories.map((c) => (
            <Link key={c._id} href={`/market?category=${c.slug}`} className="card flex flex-col items-center gap-2 px-2 py-4 text-center transition hover:border-line-strong">
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <CategoryIcon name={c.icon} className="size-5" />
              </span>
              <span className="line-clamp-2 text-xs font-semibold">{categoryName(c, locale)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mb-10">
        <SectionHeader title={t("discover.trendingShops")} />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
          {shops.items.map((s) => (
            <ShopCard key={s._id} shop={s} className="w-52 shrink-0" />
          ))}
        </div>
      </section>

      <section className="mb-10">
        <SectionHeader title={t("discover.bestSellers")} href="/market?sort=popular" />
        <ProductRow products={trending} />
      </section>

      {deals.length ? (
        <section className="mb-10">
          <SectionHeader title={t("discover.deals")} href="/market?sort=price_asc" />
          <ProductRow products={deals} />
        </section>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <SectionHeader title={t("discover.popularPosts")} href="/" linkLabel={t("discover.openFeed")} />
          <div className="grid grid-cols-3 gap-1 sm:gap-2 md:grid-cols-4">
            {posts.items.map((p) => (
              <PostTile key={p._id} post={p} />
            ))}
          </div>
        </section>
        <section>
          <SectionHeader title={t("discover.recommended")} />
          <div className="card space-y-4 p-4">
            {people.map((u) => (
              <UserRow key={u._id} user={u} followersCount={u.followersCount} />
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
