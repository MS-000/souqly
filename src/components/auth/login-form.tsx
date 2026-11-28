"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useFormSubmit } from "@/hooks/use-api-form";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client-api";
import { loginSchema } from "@/lib/validation";

type Values = z.infer<typeof loginSchema>;

/** Only same-site relative paths are accepted as a post-login destination. */
export function safeNext(next: string | null, fallback = "/") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useI18n();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema) });
  const { formError, run } = useFormSubmit(setError);

  const onSubmit = (values: Values) =>
    run(async () => {
      await api("/api/auth/login", { method: "POST", body: values });
      router.push(safeNext(params.get("next")));
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormAlert>{formError}</FormAlert>
      <Field label={t("auth.identifier")} error={errors.identifier?.message} htmlFor="identifier">
        <Input id="identifier" autoComplete="username" autoFocus aria-invalid={!!errors.identifier} {...register("identifier")} />
      </Field>
      <Field label={t("auth.password")} error={errors.password?.message} htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-[13px] font-semibold text-muted hover:text-fg">
          {t("auth.forgotLink")}
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        {t("auth.submitLogin")}
      </Button>
      <p className="pt-2 text-center text-sm text-muted">
        {t("auth.noAccount")}{" "}
        <Link href={`/register${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`} className="font-semibold text-fg hover:underline">
          {t("auth.signUpLink")}
        </Link>
      </p>
    </form>
  );
}
