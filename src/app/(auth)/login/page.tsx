import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.login");

export default async function LoginPage() {
  const { t } = await getI18n();
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">{t("auth.welcome")}</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">{t("auth.loginSubtitle")}</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
