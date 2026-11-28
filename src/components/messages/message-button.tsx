"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { api, errorMessage } from "@/lib/client-api";

/** Opens the conversation with `userId`, optionally attaching a product to the first message. */
export function MessageButton({
  userId,
  productId,
  label,
  variant = "outline",
  size = "md",
  className,
}: {
  userId: string;
  productId?: string;
  label?: string;
  variant?: "outline" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const router = useRouter();
  const { user, requireAuth, toast } = useApp();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  if (user?.id === userId) return null;

  const open = () =>
    requireAuth(async () => {
      setBusy(true);
      try {
        const { id } = await api<{ id: string }>("/api/conversations", { method: "POST", body: { userId } });
        router.push(`/messages/${id}${productId ? `?product=${productId}` : ""}`);
      } catch (e) {
        toast(errorMessage(e), "error");
        setBusy(false);
      }
    });

  return (
    <Button variant={variant} size={size} onClick={open} loading={busy} className={className}>
      {!busy ? <MessageCircle className="size-4" /> : null} {label ?? t("messages.button")}
    </Button>
  );
}
