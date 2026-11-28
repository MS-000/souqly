import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { FormAlert } from "@/components/ui/form-alert";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.reset");

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [{ token }, { t }] = await Promise.all([searchParams, getI18n()]);
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">{t("auth.resetTitle")}</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">{t("auth.resetSubtitle")}</p>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <FormAlert>
          {t("auth.resetIncomplete")}{" "}
          <Link href="/forgot-password" className="font-semibold underline">
            {t("auth.requestNewLink")}
          </Link>
        </FormAlert>
      )}
    </>
  );
}
