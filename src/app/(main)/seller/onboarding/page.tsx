import { redirect } from "next/navigation";
import { BadgePercent, Truck, Video } from "lucide-react";
import { Page } from "@/components/layout/page";
import { ShopForm } from "@/components/seller/shop-form";
import { requirePageUser } from "@/lib/auth/session";
import { listCategories } from "@/server/services/catalog.service";
import { getAccount } from "@/server/services/user.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.onboarding");

export default async function SellerOnboardingPage() {
  const user = await requirePageUser("/seller/onboarding");
  if (user.shop) redirect("/dashboard");
  const [categories, account, { t }] = await Promise.all([listCategories(), getAccount(user.id), getI18n()]);

  return (
    <Page title={t("meta.onboarding")} width="md">
      <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{t("shopForm.onboardingTitle")}</h1>
      <p className="mt-2 text-muted">{t("shopForm.onboardingDesc")}</p>
      <div className="my-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Video, title: t("shopForm.featureVideo"), text: t("shopForm.featureVideoDesc") },
          { icon: Truck, title: t("shopForm.featureWilayas"), text: t("shopForm.featureWilayasDesc") },
          { icon: BadgePercent, title: t("shopForm.featureCommission"), text: t("shopForm.featureCommissionDesc") },
        ].map((f) => (
          <div key={f.title} className="card p-4">
            <f.icon className="mb-2 size-5 text-accent" />
            <p className="text-sm font-bold">{f.title}</p>
            <p className="text-xs text-muted">{f.text}</p>
          </div>
        ))}
      </div>
      <ShopForm mode="create" categories={categories} initial={{ name: user.displayName, logo: user.avatar, phone: account?.phone ?? "", wilaya: account?.wilaya ?? "" }} />
    </Page>
  );
}
