"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { useI18n } from "@/i18n/client";
import { wilayaName } from "@/lib/wilayas";
import { cn } from "@/lib/utils";
import type { ShopSummary } from "@/types";

type ShopCardData = ShopSummary & { cover?: string; productsCount?: number; salesCount?: number; description?: string };

export function ShopCard({ shop, className }: { shop: ShopCardData; className?: string }) {
  const { t, f, locale } = useI18n();
  return (
    <Link href={`/shops/${shop.slug}`} className={cn("card group block overflow-hidden transition hover:border-line-strong", className)}>
      <div className="h-20 bg-surface-3">
        {shop.cover ? <img src={shop.cover} alt="" loading="lazy" className="h-full w-full object-cover opacity-90" /> : null}
      </div>
      <div className="-mt-7 px-3.5 pb-3.5">
        <Avatar src={shop.logo} name={shop.name} size={52} rounded="xl" className="border-[3px] border-surface" />
        <p className="mt-1.5 truncate text-sm font-bold">{shop.name}</p>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
          {shop.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-0.5">
              <Star className="size-3 fill-warning text-warning" /> {shop.ratingAvg.toFixed(1)}
            </span>
          ) : null}
          {shop.wilaya ? (
            <span className="inline-flex items-center gap-0.5 truncate">
              <MapPin className="size-3" /> {wilayaName(shop.wilaya, locale)}
            </span>
          ) : null}
        </div>
        {shop.salesCount !== undefined ? (
          <p className="mt-1 text-xs text-subtle tabular">
            {t("shop.cardStats", { products: f.count(shop.productsCount ?? 0), sales: f.count(shop.salesCount) })}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
