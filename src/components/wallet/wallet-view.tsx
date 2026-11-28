"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { ArrowDownLeft, ArrowUpRight, FlaskConical, Plus, Wallet as WalletIcon } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useFormSubmit } from "@/hooks/use-api-form";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { topupSchema, withdrawSchema } from "@/lib/validation";
import type { Paginated, Transaction, Wallet } from "@/types";

const STATUS_TONE: Record<Transaction["status"], "warning" | "success" | "neutral" | "danger"> = {
  pending: "warning",
  completed: "success",
  cancelled: "neutral",
  failed: "danger",
};

type Earnings = { revenue: number; commission: number; net: number; pipeline: number } | null;

export function WalletView({ wallet, initialTransactions, earnings, demoWallet }: { wallet: Wallet; initialTransactions: Paginated<Transaction>; earnings: Earnings; demoWallet: boolean }) {
  const router = useRouter();
  const { toast } = useApp();
  const { t, tx: translate, f } = useI18n();
  const [items, setItems] = useState(initialTransactions.items);
  const [hasMore, setHasMore] = useState(initialTransactions.hasMore);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<"topup" | "withdraw" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = async () => {
    const res = await api<{ transactions: Paginated<Transaction> }>("/api/wallet");
    setItems(res.transactions.items);
    setHasMore(res.transactions.hasMore);
    setPage(1);
    router.refresh();
  };

  const act = async (tx: Transaction, action: "confirm_mock" | "cancel") => {
    setBusy(tx._id);
    try {
      await api(`/api/wallet/transactions/${tx._id}`, { method: "PATCH", body: { action } });
      toast(action === "cancel" ? t("wallet.cancelled") : t("wallet.confirmed"));
      await refresh();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(null);
    }
  };

  const more = async () => {
    const res = await api<{ transactions: Paginated<Transaction> }>(`/api/wallet?page=${page + 1}`);
    setItems((l) => [...l, ...res.transactions.items]);
    setHasMore(res.transactions.hasMore);
    setPage(page + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/8 p-4 text-sm">
        <FlaskConical className="mt-0.5 size-5 shrink-0 text-warning" />
        <div>
          <p className="font-bold text-warning">{t("wallet.devTitle")}</p>
          <p className="mt-0.5 text-fg/80">{t("wallet.devBody")}</p>
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-muted">
              <WalletIcon className="size-4" /> {t("wallet.balance")}
            </p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight tabular">{f.dzd(wallet.balance)}</p>
            {wallet.held > 0 ? <p className="mt-1 text-sm text-muted tabular">{t("wallet.held", { amount: wallet.held })}</p> : null}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setModal("topup")}>
              <Plus className="size-4" /> {t("wallet.topup")}
            </Button>
            <Button variant="secondary" onClick={() => setModal("withdraw")} disabled={wallet.balance < 1000}>
              <ArrowUpRight className="size-4" /> {t("wallet.withdraw")}
            </Button>
          </div>
        </div>
        {earnings ? (
          <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
            {[
              [t("wallet.earnRevenue"), earnings.revenue],
              [t("wallet.earnCommission"), -earnings.commission],
              [t("wallet.earnNet"), earnings.net],
              [t("wallet.earnPipeline"), earnings.pipeline],
            ].map(([label, value], i) => (
              <div key={label as string} className={cn("p-4", i > 0 && "border-s border-line", i === 2 && "border-s-0 sm:border-s")}>
                <p className="text-xs text-muted">{label}</p>
                <p className="mt-1 text-lg font-extrabold tabular">{f.dzd(value as number)}</p>
              </div>
            ))}
          </div>
        ) : null}
      </section>
      {earnings ? <p className="-mt-3 text-xs text-muted">{t("wallet.earnNote")}</p> : null}

      <section>
        <h2 className="mb-3 text-base font-bold">{t("wallet.history")}</h2>
        {items.length === 0 ? (
          <EmptyState title={t("wallet.emptyTitle")} description={t("wallet.emptyDesc")} />
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {items.map((tx) => (
              <li key={tx._id} className="flex flex-wrap items-center gap-3 p-4">
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", tx.direction === "credit" ? "bg-success/12 text-success" : "bg-surface-3 text-fg")}>
                  {tx.direction === "credit" ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {t(`wallet.type.${tx.type}`)}
                    <Badge tone={STATUS_TONE[tx.status]}>{t(`wallet.status.${tx.status}`)}</Badge>
                    {tx.mode === "mock" ? <Badge>{t("wallet.fictive")}</Badge> : null}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {[tx.method ? translate(`wallet.methods.${tx.method}`) : "", tx.account, tx.note].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-xs text-subtle">
                    {f.date(tx.createdAt)} · <span dir="ltr">{tx.reference}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn("font-bold tabular", tx.direction === "credit" ? "text-success" : "text-fg", tx.status === "cancelled" && "text-subtle line-through")}>
                    {tx.direction === "credit" ? "+" : "−"}
                    {f.dzd(tx.amount)}
                  </span>
                </div>
                {tx.status === "pending" ? (
                  <div className="flex w-full justify-end gap-2 sm:w-auto">
                    {tx.type === "topup" && demoWallet ? (
                      <Button size="sm" variant="outline" loading={busy === tx._id} onClick={() => act(tx, "confirm_mock")}>
                        {t("wallet.simulate")}
                      </Button>
                    ) : null}
                    <Button size="sm" variant="ghost" disabled={busy === tx._id} onClick={() => act(tx, "cancel")}>
                      {t("common.cancel")}
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {hasMore ? (
          <div className="mt-4 flex justify-center">
            <Button variant="secondary" onClick={more}>
              {t("wallet.more")}
            </Button>
          </div>
        ) : null}
      </section>

      <Modal open={modal === "topup"} onClose={() => setModal(null)} title={t("wallet.topupTitle")}>
        <TopupForm onDone={async () => { setModal(null); toast(t("wallet.topupCreated")); await refresh(); }} />
      </Modal>
      <Modal open={modal === "withdraw"} onClose={() => setModal(null)} title={t("wallet.withdrawTitle")}>
        <WithdrawForm max={wallet.balance} onDone={async () => { setModal(null); toast(t("wallet.withdrawCreated")); await refresh(); }} />
      </Modal>
    </div>
  );
}

function TopupForm({ onDone }: { onDone: () => void }) {
  const { t, f } = useI18n();
  const { register, handleSubmit, setError, setValue, watch, formState: { errors, isSubmitting } } = useForm<z.infer<typeof topupSchema>>({
    resolver: zodResolver(topupSchema),
    defaultValues: { method: "edahabia" },
  });
  const { formError, run } = useFormSubmit(setError);
  const amount = watch("amount");
  return (
    <form onSubmit={handleSubmit((v) => run(async () => { await api("/api/wallet/topup", { method: "POST", body: v }); onDone(); }))} className="space-y-4 p-5" noValidate>
      <FormAlert tone="info">{t("wallet.topupDevNote")}</FormAlert>
      <div className="flex flex-wrap gap-2">
        {[1000, 2000, 5000, 10000].map((v) => (
          <button key={v} type="button" onClick={() => setValue("amount", v, { shouldValidate: true })} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", amount === v ? "border-fg bg-fg text-bg" : "border-line hover:border-line-strong")}>
            {f.dzd(v)}
          </button>
        ))}
      </div>
      <Field label={t("wallet.amount")} error={errors.amount?.message} htmlFor="amount">
        <Input id="amount" type="number" inputMode="numeric" aria-invalid={!!errors.amount} {...register("amount", { valueAsNumber: true })} />
      </Field>
      <Field label={t("wallet.method")} htmlFor="method">
        <Select id="method" {...register("method")}>
          <option value="edahabia">{t("wallet.methods.edahabia")}</option>
          <option value="cib">{t("wallet.methods.cib")}</option>
          <option value="baridimob">{t("wallet.methods.baridimob")}</option>
        </Select>
      </Field>
      <FormAlert>{formError}</FormAlert>
      <Button type="submit" className="w-full" loading={isSubmitting}>
        {t("wallet.createTopup")}
      </Button>
    </form>
  );
}

function WithdrawForm({ max, onDone }: { max: number; onDone: () => void }) {
  const { t } = useI18n();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.input<typeof withdrawSchema>, unknown, z.output<typeof withdrawSchema>>({
    resolver: zodResolver(withdrawSchema),
    defaultValues: { method: "ccp" },
  });
  const { formError, run } = useFormSubmit(setError);
  return (
    <form onSubmit={handleSubmit((v) => run(async () => { await api("/api/wallet/withdraw", { method: "POST", body: v }); onDone(); }))} className="space-y-4 p-5" noValidate>
      <FormAlert tone="info">{t("wallet.withdrawDevNote")}</FormAlert>
      <Field label={t("wallet.amountAvailable", { amount: max })} error={errors.amount?.message} htmlFor="wamount">
        <Input id="wamount" type="number" inputMode="numeric" aria-invalid={!!errors.amount} {...register("amount", { valueAsNumber: true })} />
      </Field>
      <Field label={t("wallet.to")} htmlFor="wmethod">
        <Select id="wmethod" {...register("method")}>
          <option value="ccp">{t("wallet.methods.ccp")}</option>
          <option value="baridimob">{t("wallet.methods.baridimob")}</option>
          <option value="bank">{t("wallet.methods.bank")}</option>
        </Select>
      </Field>
      <Field label={t("wallet.holder")} error={errors.accountHolder?.message} htmlFor="holder">
        <Input id="holder" aria-invalid={!!errors.accountHolder} {...register("accountHolder")} />
      </Field>
      <Field label={t("wallet.accountNumber")} error={errors.accountNumber?.message} hint={t("wallet.accountHint")} htmlFor="acct">
        <Input id="acct" dir="ltr" inputMode="numeric" autoComplete="off" aria-invalid={!!errors.accountNumber} {...register("accountNumber")} />
      </Field>
      <FormAlert>{formError}</FormAlert>
      <Button type="submit" className="w-full" loading={isSubmitting}>
        {t("wallet.sendRequest")}
      </Button>
    </form>
  );
}
