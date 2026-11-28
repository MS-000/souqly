"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/misc";
import { useI18n } from "@/i18n/client";
import { ORDER_FLOW, STATUS_TONE, type OrderStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import { wilayaName } from "@/lib/wilayas";
import type { Order } from "@/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  return <Badge tone={STATUS_TONE[status]}>{t(`order.status.${status}`)}</Badge>;
}

export function OrderTimeline({ order }: { order: Order }) {
  const { t, f } = useI18n();
  const terminalFail = ["rejected", "cancelled", "returned", "return_requested"].includes(order.status);
  const reached = new Set(order.history.map((h) => h.status));
  return (
    <div>
      <ol className="flex items-center">
        {ORDER_FLOW.map((s, i) => {
          const done = reached.has(s);
          return (
            <li key={s} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <span className={cn("flex size-7 items-center justify-center rounded-full border-2", done ? "border-accent bg-accent text-accent-ink" : "border-line text-subtle")}>
                  {done ? <Check className="size-4" strokeWidth={3} /> : <span className="text-xs font-bold">{i + 1}</span>}
                </span>
                <span className={cn("text-[11px] font-semibold whitespace-nowrap", done ? "text-fg" : "text-subtle")}>{t(`order.status.${s}`)}</span>
              </div>
              {i < ORDER_FLOW.length - 1 ? <span className={cn("mx-1 mb-5 h-0.5 flex-1", reached.has(ORDER_FLOW[i + 1]) ? "bg-accent" : "bg-line")} /> : null}
            </li>
          );
        })}
      </ol>
      {terminalFail ? (
        <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm">
          <X className="size-4 text-danger" /> {t(`order.status.${order.status}`)}
        </p>
      ) : null}
      <ul className="mt-5 space-y-2 border-t border-line pt-4">
        {[...order.history].reverse().map((h, i) => (
          <li key={i} className="flex gap-3 text-sm">
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i === 0 ? "bg-accent" : "bg-line-strong")} />
            <span className="flex-1">
              <strong className="font-semibold">{t(`order.status.${h.status}`)}</strong>
              {h.note ? <span className="text-muted"> — {h.note}</span> : h.status === "pending" ? <span className="text-muted"> — {t("order.placedNote")}</span> : null}
            </span>
            <span className="shrink-0 text-xs text-subtle">{f.date(h.at)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OrderItems({ order }: { order: Order }) {
  const { f } = useI18n();
  return (
    <ul className="divide-y divide-line">
      {order.items.map((item, i) => (
        <li key={i} className="flex gap-3 py-3">
          {item.image ? <img src={item.image} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : null}
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm font-semibold">{item.title}</p>
            <p className="text-xs text-muted">
              {item.variant ? `${item.variant} · ` : ""}
              {f.dzd(item.price)} × {item.quantity}
            </p>
          </div>
          <span className="text-sm font-bold tabular">{f.dzd(item.price * item.quantity)}</span>
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order, showCommission = false }: { order: Order; showCommission?: boolean }) {
  const { t, f } = useI18n();
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">{t("order.subtotal")}</dt>
        <dd className="tabular">{f.dzd(order.subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">{t("order.deliveryLine", { type: order.shipping.deliveryType === "home" ? t("order.home") : t("order.desk") })}</dt>
        <dd className="tabular">{order.deliveryFee === 0 ? t("common.free") : f.dzd(order.deliveryFee)}</dd>
      </div>
      {showCommission ? (
        <div className="flex justify-between">
          <dt className="text-muted">{t("order.commission")}</dt>
          <dd className="tabular">−{f.dzd(order.commission)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold">
        <dt>{t("order.total")}</dt>
        <dd className="tabular">{f.dzd(order.total)}</dd>
      </div>
      <p className="pt-1 text-xs text-muted">{order.paymentMethod === "cod" ? t("order.payCod") : t("order.payWallet")}</p>
    </dl>
  );
}

export function OrderRow({ order, href, perspective }: { order: Order; href: string; perspective: "customer" | "seller" }) {
  const { t, f, locale } = useI18n();
  const first = order.items[0];
  const units = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <Link href={href} className="flex items-center gap-3 p-4 transition hover:bg-surface-2">
      {first?.image ? <img src={first.image} alt="" className="size-14 shrink-0 rounded-xl object-cover" /> : null}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold" dir="ltr">
            {order.number}
          </span>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-0.5 truncate text-sm text-muted">
          {perspective === "customer" ? order.shop.name : `${order.shipping.fullName} · ${wilayaName(order.shipping.wilaya, locale)}`} · {t("order.units", { count: units })}
        </p>
        <p className="text-xs text-subtle">{f.date(order.createdAt)}</p>
      </div>
      <span className="text-sm font-extrabold tabular">{f.dzd(order.total)}</span>
    </Link>
  );
}

/** Shipping address block shared by the customer and seller order pages. */
export function ShippingAddress({ order }: { order: Order }) {
  const { t, locale } = useI18n();
  const s = order.shipping;
  return (
    <p className="text-muted">
      {s.deliveryType === "home" ? t("order.homeAddress", { address: s.address }) : t("order.relay")}
      {s.commune}, {wilayaName(s.wilaya, locale)}
    </p>
  );
}
