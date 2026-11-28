"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { nextStatuses, type OrderActor, type OrderStatus } from "@/lib/order-status";

const DESTRUCTIVE: OrderStatus[] = ["rejected", "cancelled", "return_requested"];
const NEEDS_CONFIRM: OrderStatus[] = ["rejected", "cancelled", "return_requested", "returned", "completed"];

/** Shows only the transitions this actor may perform; the server enforces the same rules. */
export function OrderActions({ orderId, status, actor }: { orderId: string; status: OrderStatus; actor: OrderActor }) {
  const router = useRouter();
  const { toast, refreshCounts } = useApp();
  const { t } = useI18n();
  const [pending, setPending] = useState<OrderStatus | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const options = nextStatuses(status, actor);

  if (options.length === 0) return null;

  const apply = async (next: OrderStatus) => {
    setBusy(true);
    try {
      await api(`/api/orders/${orderId}`, { method: "PATCH", body: { status: next, note: note || undefined } });
      toast(t("order.updated", { status: `@order.status.${next}` }));
      setPending(null);
      setNote("");
      refreshCounts();
      router.refresh();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {options.map((s) => (
          <Button
            key={s}
            variant={DESTRUCTIVE.includes(s) ? "danger" : "primary"}
            loading={busy && pending === s}
            disabled={busy}
            onClick={() => (NEEDS_CONFIRM.includes(s) ? setPending(s) : apply(s))}
          >
            {t(`order.action.${s}`)}
          </Button>
        ))}
      </div>
      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title={pending ? t(`order.action.${pending}`) : ""}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPending(null)}>
              {t("common.back")}
            </Button>
            <Button variant={pending && DESTRUCTIVE.includes(pending) ? "danger" : "primary"} loading={busy} onClick={() => pending && apply(pending)}>
              {t("common.confirm")}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 p-5">
          <p className="text-sm text-muted">
            {pending === "completed"
              ? t("order.confirmCompleted")
              : pending === "return_requested"
                ? t("order.confirmReturn")
                : t("order.confirmDefault")}
          </p>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={t("order.notePlaceholder")} className="min-h-20" />
        </div>
      </Modal>
    </>
  );
}
