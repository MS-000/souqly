"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Star } from "lucide-react";
import { Price } from "@/components/ui/misc";
import { useI18n } from "@/i18n/client";
import { discountPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductCard as ProductCardType } from "@/types";

export function ProductCard({ product, className }: { product: ProductCardType; className?: string }) {
  const { t, f } = useI18n();
  const off = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.stock === 0;
  return (
    <Link href={`/products/${product.slug}`} className={cn("group block min-w-0", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface-2">
        <img
          src={product.images[0]}
          alt={product.title}
          loading="lazy"
          className={cn("h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]", soldOut && "opacity-50")}
        />
        {off > 0 ? (
          <span className="absolute start-2 top-2 rounded-md bg-danger px-1.5 py-0.5 text-[11px] font-bold text-white tabular">-{off}%</span>
        ) : null}
        {soldOut ? (
          <span className="absolute inset-x-2 bottom-2 rounded-md bg-black/70 py-1 text-center text-xs font-bold">{t("product.soldOut")}</span>
        ) : null}
      </div>
      <div className="mt-2 space-y-0.5 px-0.5">
        <p className="line-clamp-2 text-[13.5px] leading-snug font-semibold">{product.title}</p>
        <Price price={product.price} compareAt={product.compareAtPrice} size="sm" />
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="truncate">{product.shop?.name}</span>
          {product.ratingCount > 0 ? (
            <span className="inline-flex shrink-0 items-center gap-0.5">
              <Star className="size-3 fill-warning text-warning" />
              {product.ratingAvg.toFixed(1)}
            </span>
          ) : null}
          {product.salesCount > 0 ? <span className="shrink-0">· {t("product.sold", { count: f.count(product.salesCount) })}</span> : null}
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, className }: { products: ProductCardType[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4", className)}>
      {products.map((p) => (
        <ProductCard key={p._id} product={p} />
      ))}
    </div>
  );
}

export function ProductRow({ products }: { products: ProductCardType[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
      {products.map((p) => (
        <ProductCard key={p._id} product={p} className="w-40 shrink-0 sm:w-44" />
      ))}
    </div>
  );
}
