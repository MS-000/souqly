import Link from "next/link";
import { LogoMark } from "@/components/layout/logo";
import { buttonClass } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoMark className="mb-6 size-12" />
      <p className="text-sm font-bold text-accent">404</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight">{t("pages.notFoundTitle")}</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">{t("pages.notFoundDesc")}</p>
      <div className="mt-6 flex gap-2">
        <Link href="/" className={buttonClass()}>
          {t("pages.backToFeed")}
        </Link>
        <Link href="/market" className={buttonClass({ variant: "secondary" })}>
          {t("nav.shop")}
        </Link>
      </div>
    </main>
  );
}
