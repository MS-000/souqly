"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useApp } from "@/components/providers/app-provider";
import { useFormSubmit } from "@/hooks/use-api-form";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client-api";
import { passwordSchema } from "@/lib/validation";

const schema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "v.passwordsMismatch", path: ["confirm"] });
type Values = z.infer<typeof schema>;

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const { toast } = useApp();
  const { t } = useI18n();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const { formError, run } = useFormSubmit(setError);

  const onSubmit = (values: Values) =>
    run(async () => {
      await api("/api/auth/reset-password", { method: "POST", body: { token, password: values.password } });
      toast(t("auth.passwordUpdated"));
      router.push("/");
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormAlert>{formError}</FormAlert>
      <Field label={t("auth.newPassword")} error={errors.password?.message} htmlFor="password">
        <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <Field label={t("auth.confirmPassword")} error={errors.confirm?.message} htmlFor="confirm">
        <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register("confirm")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        {t("auth.resetSubmit")}
      </Button>
    </form>
  );
}
