import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { MobileHeader } from "@/components/layout/mobile-nav";
import { DashboardNav } from "@/components/seller/dashboard-nav";
import { requirePageSeller } from "@/lib/auth/session";
import { getI18n } from "@/i18n/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [seller, { t }] = await Promise.all([requirePageSeller("/dashboard"), getI18n()]);
  return (
    <>
      <MobileHeader title={t("dashboard.label")} />
      <div className="mx-auto w-full max-w-7xl px-4 py-5 md:px-8 md:py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wide text-accent uppercase">{t("dashboard.label")}</p>
            <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">{seller.shop.name}</h1>
          </div>
          <Link href={`/shops/${seller.shop.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
            {t("dashboard.viewShop")} <ExternalLink className="size-3.5" />
          </Link>
        </div>
        <DashboardNav />
        <div className="mt-6">{children}</div>
      </div>
    </>
  );
}
