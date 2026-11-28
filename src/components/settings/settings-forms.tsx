"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LogOut } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useLogout } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SingleMediaInput } from "@/components/ui/media-input";
import { useFormSubmit } from "@/hooks/use-api-form";
import { api } from "@/lib/client-api";
import { changePasswordSchema, profileSchema } from "@/lib/validation";
import { useI18n } from "@/i18n/client";
import { wilayaOptions } from "@/lib/wilayas";

type Account = { username: string; displayName: string; avatar: string; bio: string; phone: string; wilaya: string };

export function ProfileForm({ account }: { account: Account }) {
  const router = useRouter();
  const { toast } = useApp();
  const { t, locale } = useI18n();
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<z.input<typeof profileSchema>, unknown, z.output<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: account,
  });
  const { formError, run } = useFormSubmit(setError);
  const bio = watch("bio") ?? "";

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((values) =>
        run(async () => {
          const { user } = await api<{ user: { username: string } }>("/api/users/me", { method: "PATCH", body: values });
          toast(t("settings.saved"));
          router.refresh();
          if (user.username !== account.username) router.push(`/u/${user.username}`);
        }),
      )}
    >
      <SingleMediaInput value={watch("avatar") ?? ""} onChange={(v) => setValue("avatar", v, { shouldDirty: true })} shape="round" label={t("settings.changePhoto")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("auth.displayName")} error={errors.displayName?.message} htmlFor="displayName">
          <Input id="displayName" aria-invalid={!!errors.displayName} {...register("displayName")} />
        </Field>
        <Field label={t("auth.username")} error={errors.username?.message} htmlFor="username">
          <Input id="username" dir="ltr" aria-invalid={!!errors.username} {...register("username")} />
        </Field>
      </div>
      <Field label={t("settings.bio")} error={errors.bio?.message} hint={`${bio.length}/160`} htmlFor="bio">
        <Textarea id="bio" dir="auto" maxLength={160} className="min-h-20" {...register("bio")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("settings.phone")} error={errors.phone?.message} hint={t("settings.phoneHint")} htmlFor="phone">
          <Input id="phone" dir="ltr" type="tel" placeholder="0555 12 34 56" aria-invalid={!!errors.phone} {...register("phone")} />
        </Field>
        <Field label={t("settings.wilaya")} htmlFor="wilaya">
          <Select id="wilaya" {...register("wilaya")}>
            <option value="">—</option>
            {wilayaOptions(locale).map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <FormAlert>{formError}</FormAlert>
      <div className="flex justify-end">
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}

const passwordForm = changePasswordSchema
  .extend({ confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: "v.passwordsMismatch", path: ["confirm"] });

export function ChangePasswordForm() {
  const { toast } = useApp();
  const { t } = useI18n();
  const logout = useLogout();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof passwordForm>>({ resolver: zodResolver(passwordForm) });
  const { formError, run } = useFormSubmit(setError);

  return (
    <>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((v) =>
          run(async () => {
            await api("/api/auth/change-password", { method: "POST", body: { currentPassword: v.currentPassword, newPassword: v.newPassword } });
            reset();
            toast(t("settings.passwordChanged"));
          }),
        )}
      >
        <Field label={t("settings.currentPassword")} error={errors.currentPassword?.message} htmlFor="current">
          <Input id="current" type="password" autoComplete="current-password" aria-invalid={!!errors.currentPassword} {...register("currentPassword")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("settings.newPassword")} error={errors.newPassword?.message} htmlFor="new">
            <Input id="new" type="password" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...register("newPassword")} />
          </Field>
          <Field label={t("settings.confirm")} error={errors.confirm?.message} htmlFor="confirm">
            <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register("confirm")} />
          </Field>
        </div>
        <FormAlert>{formError}</FormAlert>
        <div className="flex justify-end">
          <Button type="submit" variant="secondary" loading={isSubmitting}>
            {t("settings.changePassword")}
          </Button>
        </div>
      </form>
      <div className="mt-6 border-t border-line pt-5">
        <Button variant="danger" onClick={logout}>
          <LogOut className="size-4" /> {t("nav.logout")}
        </Button>
      </div>
    </>
  );
}
