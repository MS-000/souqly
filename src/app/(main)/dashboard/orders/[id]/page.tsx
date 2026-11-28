import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import { MessageButton } from "@/components/messages/message-button";
import { OrderActions } from "@/components/orders/order-actions";
import { OrderItems, OrderStatusBadge, OrderTimeline, OrderTotals, ShippingAddress } from "@/components/orders/order-ui";
import { Avatar } from "@/components/ui/avatar";
import { isObjectId } from "@/lib/api";
import { requirePageSeller } from "@/lib/auth/session";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";
import { getOrderForUser } from "@/server/services/order.service";

export const generateMetadata = titled("meta.sellerOrder");

export default async function SellerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const seller = await requirePageSeller(`/dashboard/orders/${id}`);
  if (!isObjectId(id)) notFound();
  const [result, { t, f }] = await Promise.all([getOrderForUser(id, seller), getI18n()]);
  if (!result || result.actor !== "seller") notFound();
  const { order } = result;
  const s = order.shipping;

  return (
    <div>
      <Link href="/dashboard/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
        <ArrowLeft className="size-4 rtl:-scale-x-100" /> {t("order.backToOrders")}
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-extrabold tracking-tight" dir="ltr">{order.number}</h2>
        <OrderStatusBadge status={order.status} />
        <span className="text-sm text-muted">{f.date(order.createdAt)}</span>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <OrderTimeline order={order} />
          </section>
          <section className="card p-5">
            <h3 className="mb-1 text-base font-bold">{t("order.toPrepare")}</h3>
            <OrderItems order={order} />
          </section>
        </div>
        <aside className="space-y-4">
          <section className="card space-y-4 p-5">
            <OrderTotals order={order} showCommission />
            <OrderActions orderId={order._id} status={order.status} actor="seller" />
          </section>
          <section className="card space-y-2 p-5 text-sm">
            <h3 className="text-base font-bold">{t("order.customer")}</h3>
            <Link href={`/u/${order.customer.username}`} className="flex items-center gap-2 hover:underline">
              <Avatar src={order.customer.avatar} name={order.customer.displayName} size={28} /> {order.customer.displayName}
            </Link>
            <p className="pt-2 font-semibold">{s.fullName}</p>
            <a href={`tel:${s.phone}`} className="flex items-center gap-2 text-muted hover:text-fg">
              <Phone className="size-4" /> <span dir="ltr">{s.phone}</span>
            </a>
            <ShippingAddress order={order} />
            {s.note ? <p className="rounded-lg bg-surface-2 p-2 text-muted italic">« {s.note} »</p> : null}
            <MessageButton userId={order.customer._id} label={t("messages.writeCustomer")} variant="secondary" size="sm" className="mt-2 w-full" />
          </section>
        </aside>
      </div>
    </div>
  );
}
