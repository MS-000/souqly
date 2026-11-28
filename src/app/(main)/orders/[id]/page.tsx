import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Star, Store } from "lucide-react";
import { Page } from "@/components/layout/page";
import { MessageButton } from "@/components/messages/message-button";
import { OrderActions } from "@/components/orders/order-actions";
import { OrderItems, OrderStatusBadge, OrderTimeline, OrderTotals, ShippingAddress } from "@/components/orders/order-ui";
import { buttonClass } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { requirePageUser } from "@/lib/auth/session";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";
import { isObjectId } from "@/lib/api";
import { getOrderForUser } from "@/server/services/order.service";

export const generateMetadata = titled("meta.order");

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ placed?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requirePageUser(`/orders/${id}`);
  if (!isObjectId(id)) notFound();
  const [result, { t, f }] = await Promise.all([getOrderForUser(id, user), getI18n()]);
  if (!result) notFound();
  const { order } = result;

  return (
    <Page title={order.number} width="lg">
      <Link href="/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
        <ArrowLeft className="size-4 rtl:-scale-x-100" /> {t("order.back")}
      </Link>
      {sp.placed ? <FormAlert tone="success" className="mb-4">{t("order.placedOne")}</FormAlert> : null}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight" dir="ltr">{order.number}</h1>
        <OrderStatusBadge status={order.status} />
        <span className="text-sm text-muted">{t("order.placedOn", { date: f.date(order.createdAt) })}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <OrderTimeline order={order} />
          </section>
          <section className="card p-5">
            <h2 className="mb-1 text-base font-bold">{t("order.items")}</h2>
            <OrderItems order={order} />
            {order.status === "completed" ? (
              <div className="mt-3 space-y-2 border-t border-line pt-3">
                <p className="text-sm text-muted">{t("order.rateHint")}</p>
                <div className="flex flex-wrap gap-2">
                  {order.items.map((item, i) => (
                    <Link key={i} href={`/p/${item.product}`} className={buttonClass({ variant: "secondary", size: "sm" })}>
                      <Star className="size-3.5 text-warning" /> {t("order.rate", { title: item.title.length > 28 ? `${item.title.slice(0, 28)}…` : item.title })}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>

        <aside className="space-y-4">
          <section className="card space-y-4 p-5">
            <OrderTotals order={order} />
            <OrderActions orderId={order._id} status={order.status} actor="customer" />
          </section>
          <section className="card space-y-2 p-5 text-sm">
            <h2 className="text-base font-bold">{t("order.delivery")}</h2>
            <p>{order.shipping.fullName}</p>
            <p className="text-muted" dir="ltr">{order.shipping.phone}</p>
            <ShippingAddress order={order} />
            {order.shipping.note ? <p className="text-muted italic">« {order.shipping.note} »</p> : null}
          </section>
          <section className="card space-y-3 p-5 text-sm">
            <h2 className="text-base font-bold">{t("order.seller")}</h2>
            <Link href={`/shops/${order.shop.slug}`} className="flex items-center gap-2 font-semibold hover:underline">
              <Store className="size-4 text-muted" /> {order.shop.name}
            </Link>
            {order.shop.phone ? (
              <a href={`tel:${order.shop.phone}`} className="flex items-center gap-2 text-muted hover:text-fg">
                <Phone className="size-4" /> <span dir="ltr">{order.shop.phone}</span>
              </a>
            ) : null}
            <MessageButton userId={order.shop.owner} label={t("messages.writeSeller")} variant="secondary" size="sm" className="w-full" />
          </section>
        </aside>
      </div>
    </Page>
  );
}
