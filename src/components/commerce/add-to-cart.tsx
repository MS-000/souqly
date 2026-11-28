"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { api, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import { formatVariant } from "@/lib/variants";
import type { Variant } from "@/types";

export function QuantityStepper({ value, onChange, max, min = 1, disabled }: { value: number; onChange: (n: number) => void; max: number; min?: number; disabled?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="inline-flex h-10 items-center rounded-xl border border-line bg-surface-2">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={disabled || value <= min} className="flex h-full w-10 items-center justify-center text-muted hover:text-fg disabled:opacity-40" aria-label={t("product.decrease")}>
        <Minus className="size-4" />
      </button>
      <span className="w-8 text-center text-sm font-bold tabular" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max} className="flex h-full w-10 items-center justify-center text-muted hover:text-fg disabled:opacity-40" aria-label={t("product.increase")}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function AddToCart({ productId, variants, stock, isOwner }: { productId: string; variants: Variant[]; stock: number; isOwner: boolean }) {
  const router = useRouter();
  const { requireAuth, toast, setCartCount } = useApp();
  const { t } = useI18n();
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState<"cart" | "buy" | null>(null);
  const [missing, setMissing] = useState(false);
  const complete = variants.every((v) => selection[v.name]);

  const add = (mode: "cart" | "buy") =>
    requireAuth(async () => {
      if (!complete) {
        setMissing(true);
        return;
      }
      setBusy(mode);
      try {
        const { count } = await api<{ count: number }>("/api/cart", {
          method: "POST",
          body: { productId, variant: formatVariant(variants, selection), quantity },
        });
        setCartCount(count);
        if (mode === "buy") router.push("/checkout");
        else toast(t("product.added"));
      } catch (e) {
        toast(errorMessage(e), "error");
      } finally {
        setBusy(null);
      }
    });

  if (isOwner) {
    return <p className="rounded-xl border border-line bg-surface-2 p-4 text-sm text-muted">{t("product.ownProduct")}</p>;
  }

  return (
    <div className="space-y-5">
      {variants.map((v) => (
        <div key={v.name}>
          <p className="mb-2 text-sm font-semibold">
            {v.name}
            {selection[v.name] ? <span className="font-normal text-muted">: {selection[v.name]}</span> : null}
          </p>
          <div className="flex flex-wrap gap-2">
            {v.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSelection((s) => ({ ...s, [v.name]: opt }));
                  setMissing(false);
                }}
                className={cn(
                  "min-w-12 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors",
                  selection[v.name] === opt ? "border-fg bg-fg text-bg" : "border-line bg-surface-2 hover:border-line-strong",
                )}
                aria-pressed={selection[v.name] === opt}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      {missing ? <p className="text-sm font-medium text-danger">{t("product.choose", { names: variants.filter((v) => !selection[v.name]).map((v) => v.name).join(", ") })}</p> : null}

      <div className="flex items-center gap-3">
        <QuantityStepper value={quantity} onChange={setQuantity} max={Math.max(1, Math.min(stock, 99))} disabled={stock === 0} />
        <span className={cn("text-sm", stock === 0 ? "text-danger" : stock <= 5 ? "text-warning" : "text-muted")}>
          {stock === 0 ? t("product.outOfStock") : stock <= 5 ? t("product.lowStock", { count: stock }) : t("product.inStock")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="lg" onClick={() => add("cart")} loading={busy === "cart"} disabled={stock === 0 || busy !== null}>
          <ShoppingBag className="size-4" /> {t("product.addToCart")}
        </Button>
        <Button size="lg" onClick={() => add("buy")} loading={busy === "buy"} disabled={stock === 0 || busy !== null}>
          <Zap className="size-4" /> {t("product.order")}
        </Button>
      </div>
    </div>
  );
}
