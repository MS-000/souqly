import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, MapPin, PackageCheck, RotateCcw, Truck } from "lucide-react";
import { Page } from "@/components/layout/page";
import { AddToCart } from "@/components/commerce/add-to-cart";
import { ProductGallery } from "@/components/commerce/product-gallery";
import { ProductRow } from "@/components/commerce/product-card";
import { ReviewList } from "@/components/commerce/reviews";
import { MessageButton } from "@/components/messages/message-button";
import { FollowButton } from "@/components/social/follow-button";
import { PostTile } from "@/components/social/post-grid";
import { Avatar } from "@/components/ui/avatar";
import { Badge, Price, SectionHeader, Stars } from "@/components/ui/misc";
import { getCurrentUser } from "@/lib/auth/session";
import { categoryName } from "@/lib/categories";
import { wilayaName } from "@/lib/wilayas";
import { getI18n } from "@/i18n/server";
import { getProductBySlug, getShopBySlug, relatedProducts } from "@/server/services/catalog.service";
import { postsForProduct } from "@/server/services/post.service";
import { listReviews, reviewEligibility } from "@/server/services/review.service";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [product, { t }] = await Promise.all([getProductBySlug((await params).slug), getI18n()]);
  return product ? { title: product.title, description: product.description.slice(0, 150) } : { title: t("meta.product") };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [user, { t, f, locale }] = await Promise.all([getCurrentUser(), getI18n()]);
  const product = await getProductBySlug(slug, user?.shop?.id);
  if (!product) notFound();

  const [shop, related, posts, reviews, eligibility] = await Promise.all([
    getShopBySlug(product.shop.slug, user?.id),
    relatedProducts(product),
    postsForProduct(product._id, user?.id),
    listReviews({ product: product._id }),
    user ? reviewEligibility(user.id, product._id) : Promise.resolve({ canReview: false }),
  ]);
  const isOwner = user?.shop?.id === product.shop._id;

  return (
    <Page title={product.shop.name} width="xl">
      <nav className="mb-4 hidden items-center gap-1 text-sm text-muted md:flex">
        <Link href="/market" className="hover:text-fg">
          {t("nav.shop")}
        </Link>
        {product.category ? (
          <>
            <ChevronRight className="size-3.5 rtl:-scale-x-100" />
            <Link href={`/market?category=${product.category.slug}`} className="hover:text-fg">
              {categoryName(product.category, locale)}
            </Link>
          </>
        ) : null}
        <ChevronRight className="size-3.5 rtl:-scale-x-100" />
        <span className="truncate text-fg">{product.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
        <ProductGallery images={product.images} video={product.video} title={product.title} />

        <div>
          {product.status !== "active" ? (
            <Badge tone="warning" className="mb-3">
              {product.status === "draft" ? t("product.draft") : t("product.archived")}
            </Badge>
          ) : null}
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight md:text-3xl">{product.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
            <a href="#avis">
              <Stars value={product.ratingAvg} count={product.ratingCount} />
            </a>
            {product.salesCount > 0 ? <span>· {t("product.sold", { count: f.count(product.salesCount) })}</span> : null}
          </div>
          <Price price={product.price} compareAt={product.compareAtPrice} size="lg" className="mt-4" />

          <div className="mt-6">
            <AddToCart productId={product._id} variants={product.variants} stock={product.stock} isOwner={isOwner} />
          </div>

          {shop ? (
            <div className="mt-6 space-y-2 rounded-2xl border border-line p-4 text-sm">
              <p className="flex items-center gap-2.5">
                <Truck className="size-4 text-accent" /> {t("product.homeDelivery")} <strong className="ms-auto tabular">{f.dzd(shop.deliveryFeeHome)}</strong>
              </p>
              <p className="flex items-center gap-2.5">
                <PackageCheck className="size-4 text-accent" /> {t("product.deskDelivery")} <strong className="ms-auto tabular">{f.dzd(shop.deliveryFeeDesk)}</strong>
              </p>
              {shop.freeDeliveryThreshold > 0 ? (
                <p className="text-xs text-muted">{t("product.freeFrom", { amount: shop.freeDeliveryThreshold })}</p>
              ) : null}
              <p className="flex items-center gap-2.5 text-muted">
                <RotateCcw className="size-4" /> {t("product.codReturn")}
              </p>
            </div>
          ) : null}

          {shop ? (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line p-4">
              <Link href={`/shops/${shop.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar src={shop.logo} name={shop.name} size={48} rounded="xl" />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{shop.name}</span>
                  <span className="flex items-center gap-1 text-xs text-muted">
                    <MapPin className="size-3" /> {t("product.shopLine", { wilaya: wilayaName(shop.wilaya, locale), count: f.count(shop.followersCount) })}
                  </span>
                </span>
              </Link>
              <FollowButton userId={shop.ownerUser._id} initialFollowing={shop.isFollowing} size="sm" />
            </div>
          ) : null}
          {shop && !isOwner ? (
            <MessageButton userId={shop.ownerUser._id} productId={product._id} label={t("messages.askSeller")} variant="ghost" className="mt-2 w-full" />
          ) : null}

          <section className="mt-8">
            <h2 className="mb-2 text-base font-bold">{t("product.description")}</h2>
            <p dir="auto" className="text-sm leading-relaxed whitespace-pre-line text-fg/85">{product.description || t("product.noDescription")}</p>
            {product.tags.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {product.tags.map((t) => (
                  <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="rounded-md bg-surface-2 px-2 py-1 text-xs text-muted hover:text-fg">
                    {t}
                  </Link>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </div>

      {posts.length ? (
        <section className="mt-14">
          <SectionHeader title={t("product.seenInVideos")} />
          <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 sm:gap-2 lg:grid-cols-6">
            {posts.map((p) => (
              <PostTile key={p._id} post={p} />
            ))}
          </div>
        </section>
      ) : null}

      <section id="avis" className="mt-14 max-w-3xl scroll-mt-20">
        <SectionHeader title={t("product.reviews", { count: product.ratingCount })} />
        <ReviewList initial={reviews} endpoint={`/api/products/${product._id}/reviews`} canReview={eligibility.canReview} productId={product._id} />
      </section>

      {related.length ? (
        <section className="mt-14">
          <SectionHeader title={t("product.related")} />
          <ProductRow products={related} />
        </section>
      ) : null}
    </Page>
  );
}
