/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MapPin, MessageCircle, Pencil, Phone, Star, Truck } from "lucide-react";
import { MobileHeader } from "@/components/layout/mobile-nav";
import { ProductGrid } from "@/components/commerce/product-card";
import { ProductFilters } from "@/components/commerce/product-filters";
import { ReviewList } from "@/components/commerce/reviews";
import { MessageButton } from "@/components/messages/message-button";
import { FollowButton } from "@/components/social/follow-button";
import { PostGrid } from "@/components/social/post-grid";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { Tabs } from "@/components/ui/tabs";
import { getCurrentUser } from "@/lib/auth/session";
import { wilayaName } from "@/lib/wilayas";
import { getI18n } from "@/i18n/server";
import { productQuerySchema } from "@/lib/validation";
import { getShopBySlug, listCategories, listProducts } from "@/server/services/catalog.service";
import { listUserPosts } from "@/server/services/post.service";
import { listReviews } from "@/server/services/review.service";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [shop, { t }] = await Promise.all([getShopBySlug((await params).slug), getI18n()]);
  return shop ? { title: shop.name, description: shop.description } : { title: t("meta.shop") };
}

export default async function ShopPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [user, { t, f, locale }] = await Promise.all([getCurrentUser(), getI18n()]);
  const shop = await getShopBySlug(slug, user?.id);
  if (!shop) notFound();

  const tab = sp.tab === "videos" ? "videos" : sp.tab === "reviews" ? "reviews" : "products";
  const base = `/shops/${shop.slug}`;
  const intlPhone = shop.phone ? `213${shop.phone.replace(/^0/, "")}` : "";

  let content: React.ReactNode;
  if (tab === "videos") {
    const posts = await listUserPosts(shop.owner, user?.id);
    content = <PostGrid initial={posts} endpoint={`/api/users/${shop.owner}/posts`} emptyTitle={t("shop.noPosts")} />;
  } else if (tab === "reviews") {
    const reviews = await listReviews({ shop: shop._id });
    content = (
      <div className="max-w-3xl">
        <ReviewList initial={reviews} showProduct />
      </div>
    );
  } else {
    const [categories, products] = await Promise.all([
      listCategories(),
      listProducts(productQuerySchema.parse({ ...sp, shop: shop._id, limit: 24 })),
    ]);
    content = (
      <>
        <div className="mb-6">
          <Suspense>
            <ProductFilters categories={categories} />
          </Suspense>
        </div>
        {products.items.length ? <ProductGrid products={products.items} className="lg:grid-cols-5" /> : <EmptyState title={t("shop.noProducts")} description={t("shop.noProductsDesc")} />}
        <Pagination page={products.page} hasMore={products.hasMore} basePath={base} params={sp} />
      </>
    );
  }

  return (
    <>
      <MobileHeader title={shop.name} />
      <div className="relative h-40 bg-surface-2 md:h-56">
        {shop.cover ? <img src={shop.cover} alt="" className="h-full w-full object-cover" /> : null}
        <div className="absolute inset-0 bg-gradient-to-t from-bg to-transparent" />
      </div>
      <main className="mx-auto max-w-7xl px-4 md:px-8">
        <section className="relative -mt-14 flex flex-col gap-5 md:flex-row md:items-end">
          <Avatar src={shop.logo} name={shop.name} size={112} rounded="xl" className="border-4 border-bg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{shop.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <Link href={`/u/${shop.ownerUser.username}`} className="hover:text-fg" dir="ltr">
                @{shop.ownerUser.username}
              </Link>
              {shop.wilaya ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" /> {wilayaName(shop.wilaya, locale)}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1">
                <Star className="size-3.5 fill-warning text-warning" /> {shop.ratingCount ? t("shop.ratingLine", { avg: shop.ratingAvg.toFixed(1), count: shop.ratingCount }) : t("shop.new")}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {shop.isOwner ? (
              <Link href="/dashboard/settings" className={buttonClass({ variant: "secondary" })}>
                <Pencil className="size-4" /> {t("shop.edit")}
              </Link>
            ) : (
              <>
                <FollowButton userId={shop.ownerUser._id} initialFollowing={shop.isFollowing} refresh />
                <MessageButton userId={shop.ownerUser._id} />
              </>
            )}
            {shop.phone ? (
              <>
                <a href={`tel:${shop.phone}`} className={buttonClass({ variant: "outline" })}>
                  <Phone className="size-4" /> {t("shop.call")}
                </a>
                <a href={`https://wa.me/${intlPhone}`} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "outline" })}>
                  <MessageCircle className="size-4" /> {t("shop.whatsapp")}
                </a>
              </>
            ) : null}
          </div>
        </section>

        <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
          <p dir="auto" className="max-w-2xl text-sm leading-relaxed text-fg/85">{shop.description}</p>
          <dl className="flex gap-6 text-center">
            {[
              [t("shop.followers"), f.count(shop.followersCount)],
              [t("shop.products"), f.count(shop.productsCount)],
              [t("shop.sales"), f.count(shop.salesCount)],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="text-lg font-extrabold tabular">{value}</dd>
                <dt className="text-xs text-muted">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted">
          <Truck className="size-4 text-accent" /> {t("shop.delivery", { home: f.dzd(shop.deliveryFeeHome), desk: f.dzd(shop.deliveryFeeDesk) })}
          {shop.freeDeliveryThreshold > 0 ? t("shop.freeFrom", { amount: shop.freeDeliveryThreshold }) : ""}
        </p>

        <Tabs
          className="mt-8 mb-6"
          value={tab}
          tabs={[
            { value: "products", label: t("shop.tabProducts"), href: base },
            { value: "videos", label: t("shop.tabVideos"), href: `${base}?tab=videos` },
            { value: "reviews", label: t("shop.tabReviews"), href: `${base}?tab=reviews`, count: shop.ratingCount },
          ]}
        />
        <div className="pb-12">{content}</div>
      </main>
    </>
  );
}
