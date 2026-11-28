"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ChevronRight, Star } from "lucide-react";
import { Price } from "@/components/ui/misc";
import type { ProductCard } from "@/types";

export function TaggedProductList({ products, onNavigate }: { products: ProductCard[]; onNavigate?: () => void }) {
  return (
    <ul className="divide-y divide-line">
      {products.map((p) => (
        <li key={p._id}>
          <Link href={`/products/${p.slug}`} onClick={onNavigate} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
            <img src={p.images[0]} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-semibold">{p.title}</p>
              <p className="mt-0.5 truncate text-xs text-muted">
                {p.shop.name}
                {p.ratingCount > 0 ? (
                  <span className="ms-2 inline-flex items-center gap-0.5">
                    <Star className="size-3 fill-warning text-warning" /> {p.ratingAvg.toFixed(1)}
                  </span>
                ) : null}
              </p>
              <Price price={p.price} compareAt={p.compareAtPrice} size="sm" className="mt-1" />
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted rtl:-scale-x-100" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
