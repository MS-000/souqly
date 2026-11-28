"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useState } from "react";
import { ShoppingBag, Store, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Cart, CartGroup } from "@/types";
import { QuantityStepper } from "./add-to-cart";

export function estimateDelivery(group: CartGroup, type: "home" | "desk" = "home") {
  if (group.shop.freeDeliveryThreshold > 0 && group.subtotal >= group.shop.freeDeliveryThreshold) return 0;
  return type === "home" ? group.shop.deliveryFeeHome : group.shop.deliveryFeeDesk;
}

export function CartView({ initial }: { initial: Cart }) {
  const { toast, setCartCount } = useApp();
  const { t, f } = useI18n();
  const [cart, setCart] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  const apply = (next: Cart) => {
    setCart(next);
    setCartCount(next.count);
  };

  const update = async (itemId: string, quantity: number) => {
    setBusy(itemId);
    try {
      apply((await api<{ cart: Cart }>("/api/cart", { method: "PATCH", body: { itemId, quantity } })).cart);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (itemId: string) => {
    setBusy(itemId);
    try {
      apply((await api<{ cart: Cart }>(`/api/cart?itemId=${itemId}`, { method: "DELETE" })).cart);
      toast(t("cart.removed"), "info");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(null);
    }
  };

  if (cart.groups.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag className="size-6" />}
        title={t("cart.emptyTitle")}
        description={t("cart.emptyDesc")}
        action={
          <Link href="/market" className={buttonClass()}>
            {t("cart.explore")}
          </Link>
        }
      />
    );
  }

  const delivery = cart.groups.reduce((n, g) => n + estimateDelivery(g), 0);
  const unavailable = cart.groups.some((g) => g.items.some((i) => !i.available));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        {cart.groups.map((group) => (
          <section key={group.shop._id} className="card overflow-hidden">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <Link href={`/shops/${group.shop.slug}`} className="flex items-center gap-2 text-sm font-bold hover:underline">
                <Store className="size-4 text-muted" /> {group.shop.name}
              </Link>
              <span className="text-xs text-muted">
                {t("cart.deliveryFrom", { amount: Math.min(group.shop.deliveryFeeDesk, group.shop.deliveryFeeHome) })}
                {group.shop.freeDeliveryThreshold > 0 ? t("cart.freeFrom", { amount: group.shop.freeDeliveryThreshold }) : ""}
              </span>
            </header>
            <ul className="divide-y divide-line">
              {group.items.map((item) => (
                <li key={item._id} className={cn("flex gap-3 p-4", busy === item._id && "opacity-60")}>
                  <Link href={`/products/${item.product.slug}`} className="shrink-0">
                    <img src={item.product.images[0]} alt="" className="size-20 rounded-xl object-cover sm:size-24" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/products/${item.product.slug}`} className="line-clamp-2 text-sm font-semibold hover:underline">
                      {item.product.title}
                    </Link>
                    {item.variant ? <p className="mt-0.5 text-xs text-muted">{item.variant}</p> : null}
                    {!item.available ? (
                      <p className="mt-1 text-xs font-semibold text-danger">
                        {item.product.status !== "active" ? t("cart.unavailable") : t("cart.insufficient", { count: item.product.stock })}
                      </p>
                    ) : null}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                      <QuantityStepper
                        value={item.quantity}
                        max={Math.max(1, Math.min(item.product.stock, 99))}
                        onChange={(n) => update(item._id, n)}
                        disabled={busy === item._id || item.product.status !== "active"}
                      />
                      <div className="flex items-center gap-3">
                        <span className="font-bold tabular">{f.dzd(item.product.price * item.quantity)}</span>
                        <button onClick={() => remove(item._id)} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-danger" aria-label={t("common.remove")}>
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <aside className="card h-fit space-y-3 p-5 lg:sticky lg:top-6">
        <h2 className="text-base font-bold">{t("cart.summary")}</h2>
        <div className="flex justify-between text-sm">
          <span className="text-muted">{t("cart.subtotalItems", { count: cart.count })}</span>
          <span className="tabular">{f.dzd(cart.subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted">{t("cart.deliveryEstimate")}</span>
          <span className="tabular">{delivery === 0 ? t("common.free") : f.dzd(delivery)}</span>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold">
          <span>{t("cart.totalEstimate")}</span>
          <span className="tabular">{f.dzd(cart.subtotal + delivery)}</span>
        </div>
        {cart.groups.length > 1 ? <p className="text-xs text-muted">{t("cart.onePerShop", { count: cart.groups.length })}</p> : null}
        {unavailable ? <p className="text-xs font-medium text-warning">{t("cart.fixUnavailable")}</p> : null}
        <Link
          href="/checkout"
          aria-disabled={unavailable}
          className={buttonClass({ size: "lg", className: cn("w-full", unavailable && "pointer-events-none opacity-50") })}
        >
          {t("cart.checkout")}
        </Link>
        <p className="text-center text-xs text-subtle">{t("cart.codEverywhere")}</p>
      </aside>
    </div>
  );
}
