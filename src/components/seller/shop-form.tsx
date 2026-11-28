"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SingleMediaInput } from "@/components/ui/media-input";
import { useFormSubmit } from "@/hooks/use-api-form";
import { api } from "@/lib/client-api";
import { shopSchema } from "@/lib/validation";
import { useI18n } from "@/i18n/client";
import { categoryName } from "@/lib/categories";
import { wilayaOptions } from "@/lib/wilayas";
import type { Category } from "@/types";

type Values = z.input<typeof shopSchema>;

export function ShopForm({ mode, categories, initial }: { mode: "create" | "edit"; categories: Category[]; initial?: Partial<Values> }) {
  const router = useRouter();
  const { toast } = useApp();
  const { t, locale } = useI18n();
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, z.output<typeof shopSchema>>({
    resolver: zodResolver(shopSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      phone: "",
      email: "",
      wilaya: "",
      address: "",
      logo: "",
      cover: "",
      deliveryFeeHome: 600,
      deliveryFeeDesk: 400,
      freeDeliveryThreshold: 0,
      ...initial,
    },
  });
  const { formError, run } = useFormSubmit(setError);
  const description = watch("description") ?? "";

  const onSubmit = (values: z.output<typeof shopSchema>) =>
    run(async () => {
      if (mode === "create") {
        await api("/api/shops", { method: "POST", body: values });
        toast(t("shopForm.created"));
        router.push("/dashboard");
      } else {
        await api("/api/shops/me", { method: "PATCH", body: values });
        toast(t("shopForm.updated"));
      }
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <section className="card space-y-5 p-5 md:p-6">
        <h2 className="text-base font-bold">{t("shopForm.identity")}</h2>
        <div>
          <p className="mb-2 text-[13px] font-semibold">{t("shopForm.cover")}</p>
          <SingleMediaInput value={watch("cover") ?? ""} onChange={(v) => setValue("cover", v, { shouldDirty: true })} shape="wide" label={t("shopForm.addCover")} />
        </div>
        <div className="flex flex-col gap-5 sm:flex-row">
          <div>
            <p className="mb-2 text-[13px] font-semibold">{t("shopForm.logo")}</p>
            <SingleMediaInput value={watch("logo") ?? ""} onChange={(v) => setValue("logo", v, { shouldDirty: true })} label={t("shopForm.addLogo")} />
          </div>
          <div className="flex-1 space-y-4">
            <Field label={t("shopForm.name")} error={errors.name?.message} htmlFor="name">
              <Input id="name" aria-invalid={!!errors.name} {...register("name")} />
            </Field>
            <Field label={t("shopForm.category")} htmlFor="category">
              <Select id="category" {...register("category")}>
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {categoryName(c, locale)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
        <Field label={t("shopForm.description")} error={errors.description?.message} hint={`${description.length}/500`} htmlFor="description">
          <Textarea id="description" maxLength={500} {...register("description")} placeholder={t("shopForm.descriptionPlaceholder")} />
        </Field>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2 md:p-6">
        <h2 className="text-base font-bold sm:col-span-2">{t("shopForm.contact")}</h2>
        <Field label={t("shopForm.phone")} error={errors.phone?.message} htmlFor="phone">
          <Input id="phone" dir="ltr" type="tel" placeholder="0555 12 34 56" aria-invalid={!!errors.phone} {...register("phone")} />
        </Field>
        <Field label={t("shopForm.email")} error={errors.email?.message} htmlFor="email">
          <Input id="email" type="email" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label={t("checkout.wilaya")} error={errors.wilaya?.message} htmlFor="wilaya">
          <Select id="wilaya" aria-invalid={!!errors.wilaya} {...register("wilaya")}>
            <option value="">{t("checkout.choose")}</option>
            {wilayaOptions(locale).map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("shopForm.address")} error={errors.address?.message} htmlFor="address">
          <Input id="address" {...register("address")} />
        </Field>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-3 md:p-6">
        <div className="sm:col-span-3">
          <h2 className="text-base font-bold">{t("shopForm.deliveryTitle")}</h2>
          <p className="text-sm text-muted">{t("shopForm.deliveryHint")}</p>
        </div>
        <Field label={t("shopForm.home")} error={errors.deliveryFeeHome?.message} htmlFor="home">
          <Input id="home" type="number" inputMode="numeric" aria-invalid={!!errors.deliveryFeeHome} {...register("deliveryFeeHome", { valueAsNumber: true })} />
        </Field>
        <Field label={t("shopForm.desk")} error={errors.deliveryFeeDesk?.message} htmlFor="desk">
          <Input id="desk" type="number" inputMode="numeric" aria-invalid={!!errors.deliveryFeeDesk} {...register("deliveryFeeDesk", { valueAsNumber: true })} />
        </Field>
        <Field label={t("shopForm.freeFrom")} error={errors.freeDeliveryThreshold?.message} hint={t("shopForm.freeHint")} htmlFor="free">
          <Input id="free" type="number" inputMode="numeric" aria-invalid={!!errors.freeDeliveryThreshold} {...register("freeDeliveryThreshold", { valueAsNumber: true })} />
        </Field>
      </section>

      <FormAlert>{formError}</FormAlert>
      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={isSubmitting}>
          {mode === "create" ? t("shopForm.create") : t("shopForm.save")}
        </Button>
      </div>
    </form>
  );
}
