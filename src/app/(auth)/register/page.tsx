import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.register");

export default async function RegisterPage() {
  const { t } = await getI18n();
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">{t("auth.registerTitle")}</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">{t("auth.registerSubtitle")}</p>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </>
  );
}
