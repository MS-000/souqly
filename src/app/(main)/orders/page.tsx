import Link from "next/link";
import { Package } from "lucide-react";
import { Page } from "@/components/layout/page";
import { OrderRow } from "@/components/orders/order-ui";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { FormAlert } from "@/components/ui/form-alert";
import { Pagination } from "@/components/ui/pagination";
import { requirePageUser } from "@/lib/auth/session";
import { clampInt } from "@/lib/utils";
import { listCustomerOrders } from "@/server/services/order.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.orders");

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ page?: string; placed?: string }> }) {
  const user = await requirePageUser("/orders");
  const sp = await searchParams;
  const page = clampInt(sp.page, 1, 1, 200);
  const [orders, { t }] = await Promise.all([listCustomerOrders(user.id, page), getI18n()]);

  return (
    <Page title={t("order.title")} width="md">
      <PageHeader title={t("order.title")} description={t("order.desc")} />
      {sp.placed ? <FormAlert tone="success" className="mb-4">{t("order.placedBanner")}</FormAlert> : null}
      {orders.items.length ? (
        <div className="card divide-y divide-line overflow-hidden">
          {orders.items.map((o) => (
            <OrderRow key={o._id} order={o} href={`/orders/${o._id}`} perspective="customer" />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Package className="size-6" />}
          title={t("order.emptyTitle")}
          description={t("order.emptyDesc")}
          action={
            <Link href="/market" className={buttonClass()}>
              {t("order.startShopping")}
            </Link>
          }
        />
      )}
      <Pagination page={page} hasMore={orders.hasMore} basePath="/orders" params={{}} />
    </Page>
  );
}
