/* eslint-disable @next/next/no-img-element */
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Logo } from "@/components/layout/logo";
import { getI18n } from "@/i18n/server";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_520px] xl:grid-cols-[1fr_600px]">
      <div className="relative hidden overflow-hidden lg:block">
        <div className="absolute inset-0 grid grid-cols-3 gap-3 p-3 opacity-90">
          {[
            "1515886657613-9f3515b0c78f",
            "1542291026-7eec264c27ff",
            "1596462502278-27bfdc403348",
            "1523275335684-37898b6baf30",
            "1490481651871-ab68de25d43d",
            "1585386959984-a4155224a1ad",
          ].map((id, i) => (
            <div key={id} className={i % 2 ? "mt-16 overflow-hidden rounded-2xl" : "overflow-hidden rounded-2xl"}>
              <img src={`https://images.unsplash.com/photo-${id}?w=600&q=70&auto=format&fit=crop`} alt="" className="h-full max-h-[48vh] w-full object-cover" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-bg/10" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="max-w-md text-3xl leading-tight font-extrabold tracking-tight">{t("auth.tagline")}</p>
          <p className="mt-3 max-w-md text-muted">{t("auth.taglineSub")}</p>
        </div>
      </div>
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <LanguageSwitcher />
        </div>
        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-sm py-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
