/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Chips } from "@/components/ui/tabs";
import { requirePageSeller } from "@/lib/auth/session";
import { categoryName } from "@/lib/categories";
import { listSellerProducts } from "@/server/services/catalog.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.sellerProducts");

const STATUS = {
  active: { label: "dashboard.statusActive", tone: "success" },
  draft: { label: "dashboard.statusDraft", tone: "neutral" },
  archived: { label: "dashboard.statusArchived", tone: "warning" },
} as const;

export default async function SellerProductsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const seller = await requirePageSeller("/dashboard/products");
  const sp = await searchParams;
  const [products, { t, f, locale }] = await Promise.all([listSellerProducts(seller.shop.id, sp), getI18n()]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Chips
          value={sp.status ?? ""}
          items={[
            { value: "", label: t("dashboard.filterAll"), href: "/dashboard/products" },
            { value: "active", label: t("dashboard.filterActive"), href: "/dashboard/products?status=active" },
            { value: "draft", label: t("dashboard.filterDrafts"), href: "/dashboard/products?status=draft" },
            { value: "archived", label: t("dashboard.filterArchived"), href: "/dashboard/products?status=archived" },
          ]}
        />
        <div className="flex gap-2">
          <form className="hidden sm:block">
            {sp.status ? <input type="hidden" name="status" value={sp.status} /> : null}
            <input name="q" defaultValue={sp.q} placeholder={t("dashboard.searchPlaceholder")} className="h-10 w-48 rounded-xl border border-line bg-surface-2 px-3 text-sm focus:border-accent focus:outline-none" />
          </form>
          <Link href="/dashboard/products/new" className={buttonClass()}>
            <Plus className="size-4" /> {t("dashboard.newProduct")}
          </Link>
        </div>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title={t("dashboard.noProducts")}
          description={t("dashboard.noProductsDesc")}
          action={
            <Link href="/dashboard/products/new" className={buttonClass()}>
              {t("dashboard.addProduct")}
            </Link>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-line text-start text-xs text-muted">
              <tr>
                <th className="px-4 py-3 text-start font-semibold">{t("dashboard.colProduct")}</th>
                <th className="px-4 py-3 text-start font-semibold">{t("dashboard.colStatus")}</th>
                <th className="px-4 py-3 text-end font-semibold">{t("dashboard.colPrice")}</th>
                <th className="px-4 py-3 text-end font-semibold">{t("dashboard.colStock")}</th>
                <th className="px-4 py-3 text-end font-semibold">{t("dashboard.colSales")}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-surface-2">
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/products/${p._id}/edit`} className="flex items-center gap-3">
                      <img src={p.images[0]} alt="" className="size-11 rounded-lg object-cover" />
                      <span className="min-w-0">
                        <span className="line-clamp-1 font-semibold">{p.title}</span>
                        <span className="text-xs text-muted">{p.category ? categoryName(p.category, locale) : "—"}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS[p.status].tone}>{t(STATUS[p.status].label)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-end font-semibold tabular">{f.dzd(p.price)}</td>
                  <td className={`px-4 py-3 text-end tabular ${p.stock === 0 ? "text-danger" : p.stock <= 5 ? "text-warning" : ""}`}>{p.stock}</td>
                  <td className="px-4 py-3 text-end tabular">{p.salesCount}</td>
                  <td className="px-4 py-3 text-end">
                    <span className="inline-flex gap-1">
                      <Link href={`/products/${p.slug}`} className={buttonClass({ variant: "ghost", size: "sm" })}>
                        {t("common.view")}
                      </Link>
                      <Link href={`/dashboard/products/${p._id}/edit`} className={buttonClass({ variant: "secondary", size: "sm" })}>
                        <Pencil className="size-3.5" /> {t("common.edit")}
                      </Link>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
