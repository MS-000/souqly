"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { ShoppingBag, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useFormSubmit } from "@/hooks/use-api-form";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import { registerSchema } from "@/lib/validation";
import { safeNext } from "./login-form";

type Values = z.input<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useI18n();
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, z.output<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { accountType: params.get("type") === "seller" ? "seller" : "customer" },
  });
  const { formError, run } = useFormSubmit(setError);
  const accountType = watch("accountType");

  const onSubmit = (values: z.output<typeof registerSchema>) =>
    run(async () => {
      const res = await api<{ next: string }>("/api/auth/register", { method: "POST", body: values });
      router.push(values.accountType === "seller" ? res.next : safeNext(params.get("next"), res.next));
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormAlert>{formError}</FormAlert>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("auth.accountType")}>
        {(
          [
            { value: "customer", label: t("auth.buy"), sub: t("auth.buySub"), icon: ShoppingBag },
            { value: "seller", label: t("auth.sell"), sub: t("auth.sellSub"), icon: Store },
          ] as const
        ).map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={accountType === opt.value}
            onClick={() => setValue("accountType", opt.value)}
            className={cn(
              "rounded-xl border p-3 text-start transition-colors",
              accountType === opt.value ? "border-accent bg-accent/8" : "border-line bg-surface-2 hover:border-line-strong",
            )}
          >
            <opt.icon className={cn("mb-2 size-5", accountType === opt.value ? "text-accent" : "text-muted")} />
            <span className="block text-sm font-bold">{opt.label}</span>
            <span className="block text-xs text-muted">{opt.sub}</span>
          </button>
        ))}
      </div>
      <Field label={t("auth.displayName")} error={errors.displayName?.message} htmlFor="displayName">
        <Input id="displayName" autoComplete="name" placeholder="Amina Belkacem" aria-invalid={!!errors.displayName} {...register("displayName")} />
      </Field>
      <Field label={t("auth.username")} error={errors.username?.message} htmlFor="username">
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-sm text-subtle">@</span>
          <Input id="username" dir="ltr" autoComplete="username" className="ps-8" placeholder="amina.b" aria-invalid={!!errors.username} {...register("username")} />
        </div>
      </Field>
      <Field label={t("auth.email")} error={errors.email?.message} htmlFor="email">
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
      </Field>
      <Field label={t("auth.password")} error={errors.password?.message} hint={t("auth.passwordHint")} htmlFor="password">
        <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        {accountType === "seller" ? t("auth.continueShop") : t("auth.createAccount")}
      </Button>
      <p className="pt-2 text-center text-sm text-muted">
        {t("auth.alreadyRegistered")}{" "}
        <Link href="/login" className="font-semibold text-fg hover:underline">
          {t("auth.loginLink")}
        </Link>
      </p>
    </form>
  );
}
