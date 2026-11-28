import { Inbox } from "lucide-react";
import { OrderRow } from "@/components/orders/order-ui";
import { EmptyState } from "@/components/ui/misc";
import { Pagination } from "@/components/ui/pagination";
import { Chips } from "@/components/ui/tabs";
import { requirePageSeller } from "@/lib/auth/session";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";
import { clampInt } from "@/lib/utils";
import { listShopOrders } from "@/server/services/order.service";

export const generateMetadata = titled("meta.sellerOrders");

const FILTERS: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "completed", "return_requested", "returned", "rejected", "cancelled"];

export default async function SellerOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const seller = await requirePageSeller("/dashboard/orders");
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status : undefined;
  const page = clampInt(sp.page, 1, 1, 200);
  const [orders, { t }] = await Promise.all([listShopOrders(seller.shop.id, status, page), getI18n()]);

  return (
    <div>
      <Chips
        className="mb-5"
        value={status ?? ""}
        items={[{ value: "", label: t("dashboard.ordersAll"), href: "/dashboard/orders" }, ...FILTERS.map((s) => ({ value: s, label: t(`order.status.${s}`), href: `/dashboard/orders?status=${s}` }))]}
      />
      {orders.items.length ? (
        <div className="card divide-y divide-line overflow-hidden">
          {orders.items.map((o) => (
            <OrderRow key={o._id} order={o} href={`/dashboard/orders/${o._id}`} perspective="seller" />
          ))}
        </div>
      ) : (
        <EmptyState icon={<Inbox className="size-6" />} title={t("dashboard.ordersEmpty")} description={status ? t("dashboard.ordersEmptyStatus", { status: `@order.status.${status as OrderStatus}` }) : t("dashboard.ordersEmptyDesc")} />
      )}
      <Pagination page={page} hasMore={orders.hasMore} basePath="/dashboard/orders" params={{ status }} />
    </div>
  );
}
