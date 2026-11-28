import { notFound } from "next/navigation";
import { Page } from "@/components/layout/page";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ChangePasswordForm, ProfileForm } from "@/components/settings/settings-forms";
import { PageHeader } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { getAccount } from "@/server/services/user.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.settings");

export default async function SettingsPage() {
  const user = await requirePageUser("/settings");
  const [account, { t }] = await Promise.all([getAccount(user.id), getI18n()]);
  if (!account) notFound();
  return (
    <Page title={t("settings.title")} width="md">
      <PageHeader title={t("settings.title")} description={t("settings.desc")} />
      <div className="space-y-6">
        <section className="card flex flex-wrap items-center justify-between gap-4 p-5 md:p-6">
          <div>
            <h2 className="text-base font-bold">{t("settings.language")}</h2>
            <p className="text-sm text-muted">{t("settings.languageHint")}</p>
          </div>
          <LanguageSwitcher />
        </section>
        <section className="card p-5 md:p-6">
          <h2 className="mb-5 text-base font-bold">{t("settings.profile")}</h2>
          <ProfileForm account={account} />
        </section>
        <section className="card p-5 md:p-6">
          <h2 className="mb-1 text-base font-bold">{t("settings.account")}</h2>
          <p className="mb-5 text-sm text-muted">
            {t("settings.loginEmail")} <strong className="text-fg" dir="ltr">{account.email}</strong>
          </p>
          <ChangePasswordForm />
        </section>
      </div>
    </Page>
  );
}
