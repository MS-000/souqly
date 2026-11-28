"use client";
/* eslint-disable @next/next/no-img-element */

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Banknote, Building2, House, Wallet } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { useFormSubmit } from "@/hooks/use-api-form";
import { api } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { checkoutSchema } from "@/lib/validation";
import { wilayaOptions } from "@/lib/wilayas";
import type { Cart } from "@/types";
import { estimateDelivery } from "./cart-view";

type Input = z.input<typeof checkoutSchema>;
type Output = z.output<typeof checkoutSchema>;

function OptionCard({ active, onClick, icon, title, sub, disabled }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "flex items-start gap-3 rounded-xl border p-3.5 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        active ? "border-accent bg-accent/8" : "border-line bg-surface-2 hover:border-line-strong",
      )}
    >
      <span className={cn("mt-0.5", active ? "text-accent" : "text-muted")}>{icon}</span>
      <span>
        <span className="block text-sm font-bold">{title}</span>
        <span className="block text-xs text-muted">{sub}</span>
      </span>
    </button>
  );
}

export function CheckoutForm({ cart, walletBalance, defaults }: { cart: Cart; walletBalance: number; defaults: { fullName: string; phone: string; wilaya: string } }) {
  const router = useRouter();
  const { toast, refreshCounts } = useApp();
  const { t, f, locale } = useI18n();
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Input, unknown, Output>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      paymentMethod: "cod",
      shipping: { fullName: defaults.fullName, phone: defaults.phone, wilaya: defaults.wilaya, commune: "", address: "", deliveryType: "home", note: "" },
    },
  });
  const { formError, run } = useFormSubmit(setError);
  const deliveryType = watch("shipping.deliveryType");
  const payment = watch("paymentMethod");

  const available = cart.groups.map((g) => ({ ...g, items: g.items.filter((i) => i.available) })).filter((g) => g.items.length);
  const fees = available.map((g) => estimateDelivery(g, deliveryType));
  const delivery = fees.reduce((a, b) => a + b, 0);
  const total = cart.subtotal + delivery;
  const walletShort = walletBalance < total;

  const onSubmit = (values: Output) =>
    run(async () => {
      const { orders } = await api<{ orders: { _id: string; number: string }[] }>("/api/orders", { method: "POST", body: values });
      refreshCounts();
      toast(orders.length > 1 ? t("checkout.placedMany", { count: orders.length }) : t("checkout.placedOne", { number: orders[0].number }));
      router.push(orders.length === 1 ? `/orders/${orders[0]._id}?placed=1` : "/orders?placed=1");
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <section className="card space-y-4 p-5">
          <h2 className="text-base font-bold">{t("checkout.deliveryMode")}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <OptionCard active={deliveryType === "home"} onClick={() => setValue("shipping.deliveryType", "home")} icon={<House className="size-5" />} title={t("checkout.home")} sub={t("checkout.homeSub")} />
            <OptionCard active={deliveryType === "desk"} onClick={() => setValue("shipping.deliveryType", "desk")} icon={<Building2 className="size-5" />} title={t("checkout.desk")} sub={t("checkout.deskSub")} />
          </div>
        </section>

        <section className="card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="text-base font-bold sm:col-span-2">{t("checkout.contact")}</h2>
          <Field label={t("checkout.fullName")} error={errors.shipping?.fullName?.message} htmlFor="fullName">
            <Input id="fullName" autoComplete="name" aria-invalid={!!errors.shipping?.fullName} {...register("shipping.fullName")} />
          </Field>
          <Field label={t("checkout.phone")} error={errors.shipping?.phone?.message} htmlFor="phone">
            <Input id="phone" dir="ltr" type="tel" inputMode="tel" autoComplete="tel" placeholder="0555 12 34 56" aria-invalid={!!errors.shipping?.phone} {...register("shipping.phone")} />
          </Field>
          <Field label={t("checkout.wilaya")} error={errors.shipping?.wilaya?.message} htmlFor="wilaya">
            <Select id="wilaya" aria-invalid={!!errors.shipping?.wilaya} {...register("shipping.wilaya")}>
              <option value="">{t("checkout.choose")}</option>
              {wilayaOptions(locale).map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("checkout.commune")} error={errors.shipping?.commune?.message} htmlFor="commune">
            <Input id="commune" aria-invalid={!!errors.shipping?.commune} {...register("shipping.commune")} />
          </Field>
          <Field label={deliveryType === "home" ? t("checkout.address") : t("checkout.addressOptional")} error={errors.shipping?.address?.message} className="sm:col-span-2" htmlFor="address">
            <Input id="address" autoComplete="street-address" placeholder={t("checkout.addressPlaceholder")} aria-invalid={!!errors.shipping?.address} {...register("shipping.address")} />
          </Field>
          <Field label={t("checkout.note")} className="sm:col-span-2" htmlFor="note">
            <Textarea id="note" className="min-h-16" maxLength={300} {...register("shipping.note")} />
          </Field>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="text-base font-bold">{t("checkout.payment")}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <OptionCard active={payment === "cod"} onClick={() => setValue("paymentMethod", "cod")} icon={<Banknote className="size-5" />} title={t("checkout.cod")} sub={t("checkout.codSub")} />
            <OptionCard
              active={payment === "wallet"}
              onClick={() => setValue("paymentMethod", "wallet")}
              icon={<Wallet className="size-5" />}
              title={t("checkout.wallet")}
              sub={t("checkout.walletSub", { amount: walletBalance })}
              disabled={walletShort}
            />
          </div>
          {walletShort ? <p className="text-xs text-muted">{t("checkout.walletShort")}</p> : null}
          {payment === "wallet" ? <FormAlert tone="info">{t("checkout.walletDevNote")}</FormAlert> : null}
        </section>
      </div>

      <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-6">
        <h2 className="text-base font-bold">{t("checkout.yourOrder")}</h2>
        {available.map((g, i) => (
          <div key={g.shop._id} className="space-y-2 border-b border-line pb-4">
            <p className="text-xs font-bold text-muted">{g.shop.name}</p>
            {g.items.map((item) => (
              <div key={item._id} className="flex gap-3">
                <img src={item.product.images[0]} alt="" className="size-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-1 font-semibold">{item.product.title}</p>
                  <p className="text-xs text-muted">
                    {item.variant ? `${item.variant} · ` : ""}× {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold tabular">{f.dzd(item.product.price * item.quantity)}</span>
              </div>
            ))}
            <p className="flex justify-between text-xs text-muted">
              <span>{deliveryType === "home" ? t("checkout.deliveryHome") : t("checkout.deliveryDesk")}</span>
              <span className="tabular">{fees[i] === 0 ? t("common.free") : f.dzd(fees[i])}</span>
            </p>
          </div>
        ))}
        <div className="space-y-1.5 text-sm">
          <p className="flex justify-between">
            <span className="text-muted">{t("checkout.subtotal")}</span>
            <span className="tabular">{f.dzd(cart.subtotal)}</span>
          </p>
          <p className="flex justify-between">
            <span className="text-muted">{t("checkout.delivery")}</span>
            <span className="tabular">{delivery === 0 ? t("common.free") : f.dzd(delivery)}</span>
          </p>
          <p className="flex justify-between border-t border-line pt-3 text-base font-extrabold">
            <span>{t("checkout.total")}</span>
            <span className="tabular">{f.dzd(total)}</span>
          </p>
        </div>
        <FormAlert>{formError}</FormAlert>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {t("checkout.confirm")}
        </Button>
        <p className="text-center text-xs text-subtle">{t("checkout.sellerConfirms")}</p>
      </aside>
    </form>
  );
}
