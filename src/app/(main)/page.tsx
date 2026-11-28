/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Feed } from "@/components/feed/feed";
import { UserRow } from "@/components/social/user-row";
import { getCurrentUser } from "@/lib/auth/session";
import { getI18n } from "@/i18n/server";
import { trendingProducts } from "@/server/services/catalog.service";
import { getFeed, trendingHashtags } from "@/server/services/post.service";
import { suggestedUsers } from "@/server/services/user.service";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: rawTab } = await searchParams;
  const tab = rawTab === "following" ? "following" : "foryou";
  const [user, { t, f }] = await Promise.all([getCurrentUser(), getI18n()]);
  const [feed, suggestions, products, tags] = await Promise.all([
    getFeed({ viewerId: user?.id, tab, page: 1 }),
    suggestedUsers(user?.id, 5),
    trendingProducts(4),
    trendingHashtags(8),
  ]);

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_340px]">
      <Feed key={tab} initial={feed} tab={tab} />
      <aside className="hidden h-dvh overflow-y-auto border-s border-line px-6 py-6 xl:block">
        <section>
          <h2 className="mb-4 text-sm font-bold text-muted">{t("feed.suggested")}</h2>
          <div className="space-y-4">
            {suggestions.map((u) => (
              <UserRow key={u._id} user={u} followersCount={u.followersCount} />
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-muted">{t("feed.trendingShop")}</h2>
            <Link href="/market?sort=popular" className="text-xs font-semibold text-muted hover:text-fg">
              {t("common.seeAll")}
            </Link>
          </div>
          <div className="space-y-2">
            {products.map((p) => (
              <Link key={p._id} href={`/products/${p.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-surface">
                <img src={p.images[0]} alt="" className="size-14 rounded-lg object-cover" />
                <span className="min-w-0">
                  <span className="line-clamp-1 text-sm font-semibold">{p.title}</span>
                  <span className="block text-xs text-muted">{p.shop.name}</span>
                  <span className="block text-sm font-bold tabular">{f.dzd(p.price)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {tags.length ? (
          <section className="mt-8">
            <h2 className="mb-3 text-sm font-bold text-muted">{t("feed.popularTags")}</h2>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Link
                  key={tag.tag}
                  href={`/search?q=${encodeURIComponent(`#${tag.tag}`)}&type=posts`}
                  className="rounded-full border border-line px-3 py-1 text-[13px] font-semibold text-muted hover:border-line-strong hover:text-fg"
                >
                  #{tag.tag}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <p className="mt-10 text-xs leading-relaxed text-subtle">
          {t("feed.footer")}
          <br />
          {t("feed.footerDemo")}
        </p>
      </aside>
    </div>
  );
}
