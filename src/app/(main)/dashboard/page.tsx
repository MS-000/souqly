/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { AlertTriangle, Eye, Heart, Package, ShoppingCart, Star, TrendingUp, Users } from "lucide-react";
import { OrderRow } from "@/components/orders/order-ui";
import { RevenueChart } from "@/components/seller/revenue-chart";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { requirePageSeller } from "@/lib/auth/session";
import type { OrderStatus } from "@/lib/order-status";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";
import { getSellerStats } from "@/server/services/seller.service";

export const generateMetadata = titled("meta.dashboard");

function Kpi({ label, value, sub, icon: Icon }: { label: string; value: string; sub?: string; icon: typeof Package }) {
  return (
    <div className="card p-4">
      <p className="flex items-center gap-2 text-xs font-semibold text-muted">
        <Icon className="size-4" /> {label}
      </p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight tabular">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-subtle">{sub}</p> : null}
    </div>
  );
}

export default async function DashboardPage() {
  const seller = await requirePageSeller("/dashboard");
  const [s, { t, f }] = await Promise.all([getSellerStats(seller.shop.id, seller.id), getI18n()]);
  const statusEntries = Object.entries(s.byStatus).sort((a, b) => b[1] - a[1]) as [OrderStatus, number][];

  return (
    <div className="space-y-6">
      {s.pendingOrders > 0 ? (
        <Link href="/dashboard/orders?status=pending" className="flex items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/8 p-4 text-sm hover:bg-warning/12">
          <span className="font-semibold text-warning">{t("dashboard.pendingBanner", { count: s.pendingOrders })}</span>
          <span className="font-bold">{t("dashboard.process")}</span>
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={t("dashboard.revenue")} value={f.dzd(s.revenue)} sub={t("dashboard.revenueSub", { amount: s.netRevenue })} icon={TrendingUp} />
        <Kpi label={t("dashboard.orders")} value={f.count(s.totalOrders)} sub={t("dashboard.ordersSub", { completed: s.completedOrders, pending: s.pendingOrders })} icon={ShoppingCart} />
        <Kpi label={t("dashboard.unitsSold")} value={f.count(s.unitsSold)} sub={t("dashboard.unitsSub", { amount: s.pipelineRevenue })} icon={Package} />
        <Kpi label={t("dashboard.products")} value={String(s.productsCount)} sub={t("dashboard.productsSub", { count: s.activeProducts })} icon={Package} />
        <Kpi label={t("dashboard.followers")} value={f.count(s.followers)} icon={Users} />
        <Kpi label={t("dashboard.rating")} value={s.ratingCount ? `${s.ratingAvg.toFixed(1)} / 5` : "—"} sub={t("dashboard.ratingSub", { count: s.ratingCount })} icon={Star} />
        <Kpi label={t("dashboard.views")} value={f.count(s.contentViews)} sub={t("dashboard.viewsSub", { count: s.postsCount })} icon={Eye} />
        <Kpi label={t("dashboard.likes")} value={f.count(s.contentLikes)} icon={Heart} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="card p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-base font-bold">{t("dashboard.chartTitle")}</h2>
            <span className="text-xs text-muted">{t("dashboard.chartSub")}</span>
          </div>
          <RevenueChart data={s.daily} />
        </section>
        <section className="card p-5">
          <h2 className="mb-4 text-base font-bold">{t("dashboard.byStatus")}</h2>
          {statusEntries.length ? (
            <ul className="space-y-2.5">
              {statusEntries.map(([status, n]) => (
                <li key={status}>
                  <Link href={`/dashboard/orders?status=${status}`} className="flex items-center gap-3 text-sm hover:text-accent">
                    <span className="w-32 shrink-0 text-muted">{t(`order.status.${status}`)}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${(n / s.totalOrders) * 100}%` }} />
                    </span>
                    <span className="w-8 text-end font-bold tabular">{n}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{t("dashboard.noOrders")}</p>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-base font-bold">{t("dashboard.recentOrders")}</h2>
            <Link href="/dashboard/orders" className="text-sm font-semibold text-muted hover:text-fg">
              {t("dashboard.all")}
            </Link>
          </div>
          {s.recentOrders.length ? (
            <div className="divide-y divide-line">
              {s.recentOrders.map((o) => (
                <OrderRow key={o._id} order={o} href={`/dashboard/orders/${o._id}`} perspective="seller" />
              ))}
            </div>
          ) : (
            <EmptyState title={t("dashboard.noOrderYet")} description={t("dashboard.noOrderYetDesc")} />
          )}
        </section>
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-base font-bold">{t("dashboard.bestSellers")}</h2>
            <Link href="/dashboard/products" className="text-sm font-semibold text-muted hover:text-fg">
              {t("dashboard.manage")}
            </Link>
          </div>
          {s.lowStock > 0 ? (
            <p className="flex items-center gap-2 border-b border-line bg-warning/8 px-5 py-2.5 text-xs font-semibold text-warning">
              <AlertTriangle className="size-4" /> {t("dashboard.lowStock", { count: s.lowStock })}
            </p>
          ) : null}
          {s.topProducts.length ? (
            <ul className="divide-y divide-line">
              {s.topProducts.map((p) => (
                <li key={p._id}>
                  <Link href={`/dashboard/products/${p._id}/edit`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
                    <img src={p.images[0]} alt="" className="size-11 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.title}</span>
                      <span className={p.stock <= 5 ? "text-xs text-warning" : "text-xs text-muted"}>{t("dashboard.stock", { count: p.stock })}</span>
                    </span>
                    <span className="text-end text-sm">
                      <span className="block font-bold tabular">{f.count(p.salesCount)}</span>
                      <span className="text-xs text-muted">{t("dashboard.sold")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={t("dashboard.noProducts")}
              action={
                <Link href="/dashboard/products/new" className={buttonClass()}>
                  {t("dashboard.addProduct")}
                </Link>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
