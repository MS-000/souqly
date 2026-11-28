"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useFormSubmit } from "@/hooks/use-api-form";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client-api";
import { forgotPasswordSchema } from "@/lib/validation";

type Values = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [result, setResult] = useState<{ message: string; devLink?: string } | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotPasswordSchema) });
  const { formError, run } = useFormSubmit(setError);

  const onSubmit = (values: Values) =>
    run(async () => {
      setResult(await api<{ message: string; devLink?: string }>("/api/auth/forgot-password", { method: "POST", body: values }));
    });

  return (
    <>
      <Link href="/login" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
        <ArrowLeft className="size-4 rtl:-scale-x-100" /> {t("auth.backToLogin")}
      </Link>
      <h1 className="text-2xl font-extrabold tracking-tight">{t("auth.forgotTitle")}</h1>
      <p className="mt-1.5 mb-8 text-sm text-muted">{t("auth.forgotSubtitle")}</p>
      {result ? (
        <div className="space-y-4">
          <FormAlert tone="success">{result.message}</FormAlert>
          {result.devLink ? (
            <FormAlert tone="info">
              <strong>{t("auth.devModeNoMail")}</strong>{" "}
              <a href={result.devLink} className="font-semibold underline">
                {t("auth.openResetLink")}
              </a>
            </FormAlert>
          ) : null}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormAlert>{formError}</FormAlert>
          <Field label={t("auth.email")} error={errors.email?.message} htmlFor="email">
            <Input id="email" type="email" autoComplete="email" autoFocus aria-invalid={!!errors.email} {...register("email")} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t("auth.sendLink")}
          </Button>
        </form>
      )}
    </>
  );
}
