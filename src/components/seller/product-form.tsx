"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Plus, Trash2, X } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { ImageListInput, SingleMediaInput } from "@/components/ui/media-input";
import { useFormSubmit } from "@/hooks/use-api-form";
import { api } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { categoryName } from "@/lib/categories";
import { discountPercent } from "@/lib/format";
import { productSchema } from "@/lib/validation";
import type { Category, Variant } from "@/types";

type Values = z.input<typeof productSchema>;

function OptionsInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length) onChange([...new Set([...value, ...parts])].slice(0, 20));
    setDraft("");
  };
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-2 py-1.5 focus-within:border-accent">
      {value.map((o) => (
        <span key={o} className="inline-flex items-center gap-1 rounded-md bg-surface-3 px-2 py-1 text-xs font-semibold">
          {o}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== o))} aria-label={o}>
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          }
        }}
        onBlur={add}
        placeholder={value.length ? "" : placeholder}
        className="min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-subtle"
      />
    </div>
  );
}

export function ProductForm({ categories, product }: { categories: Category[]; product?: Values & { _id: string } }) {
  const router = useRouter();
  const { toast } = useApp();
  const { t, locale } = useI18n();
  const [deleting, setDeleting] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, z.output<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: product ?? {
      title: "",
      description: "",
      price: undefined as unknown as number,
      compareAtPrice: null,
      stock: 1,
      category: "",
      images: [],
      video: "",
      variants: [],
      status: "active",
      tags: [],
    },
  });
  const { formError, run } = useFormSubmit(setError);
  const variants = (watch("variants") ?? []) as Variant[];
  const images = watch("images") ?? [];
  const tags = watch("tags") ?? [];
  const off = discountPercent(Number(watch("price")) || 0, watch("compareAtPrice"));

  const setVariants = (v: Variant[]) => setValue("variants", v, { shouldDirty: true, shouldValidate: false });

  const onSubmit = (values: z.output<typeof productSchema>) =>
    run(async () => {
      if (product) {
        await api(`/api/products/${product._id}`, { method: "PATCH", body: values });
        toast(t("productForm.updated"));
      } else {
        await api("/api/products", { method: "POST", body: values });
        toast(t("productForm.created"));
      }
      router.push("/dashboard/products");
      router.refresh();
    });

  const remove = async () => {
    if (!product || !window.confirm(t("productForm.deleteConfirm"))) return;
    setDeleting(true);
    try {
      await api(`/api/products/${product._id}`, { method: "DELETE" });
      toast(t("productForm.deleted"));
      router.push("/dashboard/products");
      router.refresh();
    } catch (e) {
      toast((e as Error).message, "error");
      setDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <section className="card space-y-4 p-5 md:p-6">
          <Field label={t("productForm.title")} error={errors.title?.message} htmlFor="title">
            <Input id="title" dir="auto" aria-invalid={!!errors.title} {...register("title")} placeholder={t("productForm.titlePlaceholder")} />
          </Field>
          <Field label={t("productForm.description")} error={errors.description?.message} htmlFor="description">
            <Textarea id="description" dir="auto" className="min-h-36" maxLength={4000} {...register("description")} placeholder={t("productForm.descriptionPlaceholder")} />
          </Field>
        </section>

        <section className="card space-y-4 p-5 md:p-6">
          <h2 className="text-base font-bold">{t("productForm.media")}</h2>
          <ImageListInput value={images} onChange={(v) => setValue("images", v, { shouldValidate: true })} error={errors.images?.message} />
          {errors.images?.message ? <p className="text-xs font-medium text-danger">{t("v.addImage")}</p> : null}
          <div>
            <p className="mb-2 text-[13px] font-semibold">{t("productForm.video")}</p>
            <SingleMediaInput value={watch("video") ?? ""} onChange={(v) => setValue("video", v)} kind="video" shape="wide" label={t("productForm.addVideo")} />
          </div>
        </section>

        <section className="card space-y-4 p-5 md:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">{t("productForm.variants")}</h2>
              <p className="text-sm text-muted">{t("productForm.variantsHint")}</p>
            </div>
            <Button type="button" variant="secondary" size="sm" disabled={variants.length >= 3} onClick={() => setVariants([...variants, { name: "", options: [] }])}>
              <Plus className="size-4" /> {t("common.add")}
            </Button>
          </div>
          {variants.map((v, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[160px_minmax(0,1fr)_auto]">
              <Input value={v.name} placeholder={t("productForm.variantName")} onChange={(e) => setVariants(variants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <OptionsInput value={v.options} placeholder={t("productForm.optionsPlaceholder")} onChange={(options) => setVariants(variants.map((x, j) => (j === i ? { ...x, options } : x)))} />
              <Button type="button" variant="ghost" size="icon" onClick={() => setVariants(variants.filter((_, j) => j !== i))} aria-label={t("productForm.deleteVariant")}>
                <Trash2 className="size-4" />
              </Button>
              {errors.variants?.[i] ? <p className="text-xs text-danger sm:col-span-3">{t("productForm.variantIncomplete")}</p> : null}
            </div>
          ))}
        </section>
      </div>

      <aside className="space-y-6">
        <section className="card space-y-4 p-5">
          <Field label={t("productForm.status")} htmlFor="status">
            <Select id="status" {...register("status")}>
              <option value="active">{t("dashboard.statusActive")}</option>
              <option value="draft">{t("dashboard.statusDraft")}</option>
              <option value="archived">{t("dashboard.statusArchived")}</option>
            </Select>
          </Field>
          <Field label={t("productForm.category")} error={errors.category?.message} htmlFor="category">
            <Select id="category" aria-invalid={!!errors.category} {...register("category")}>
              <option value="">{t("checkout.choose")}</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {categoryName(c, locale)}
                </option>
              ))}
            </Select>
          </Field>
        </section>
        <section className="card space-y-4 p-5">
          <Field label={t("productForm.price")} error={errors.price?.message} htmlFor="price">
            <Input id="price" type="number" inputMode="numeric" aria-invalid={!!errors.price} {...register("price", { valueAsNumber: true })} />
          </Field>
          <Field label={t("productForm.compareAt")} error={errors.compareAtPrice?.message} hint={off > 0 ? t("productForm.compareAtOff", { percent: off }) : t("productForm.compareAtHint")} htmlFor="compare">
            <Input id="compare" type="number" inputMode="numeric" aria-invalid={!!errors.compareAtPrice} {...register("compareAtPrice", { setValueAs: (v) => (v === "" || v === null ? null : Number(v)) })} />
          </Field>
          <Field label={t("productForm.stock")} error={errors.stock?.message} htmlFor="stock">
            <Input id="stock" type="number" inputMode="numeric" aria-invalid={!!errors.stock} {...register("stock", { valueAsNumber: true })} />
          </Field>
        </section>
        <section className="card space-y-2 p-5">
          <p className="text-[13px] font-semibold">{t("productForm.tags")}</p>
          <OptionsInput value={tags} onChange={(v) => setValue("tags", v.slice(0, 10))} />
          <p className="text-xs text-subtle">{t("productForm.tagsHint")}</p>
        </section>
        <FormAlert>{formError}</FormAlert>
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" loading={isSubmitting}>
            {product ? t("productForm.saveEdit") : t("productForm.publish")}
          </Button>
          {product ? (
            <Button type="button" variant="danger" onClick={remove} loading={deleting}>
              <Trash2 className="size-4" /> {t("productForm.deleteProduct")}
            </Button>
          ) : null}
        </div>
      </aside>
    </form>
  );
}
