"use client";

import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Status message box. String children may be translation keys (they are translated) or plain text. */
export function FormAlert({ tone = "error", children, className }: { tone?: "error" | "success" | "info"; children: ReactNode; className?: string }) {
  const { tx } = useI18n();
  if (!children) return null;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm",
        tone === "error" && "border-danger/30 bg-danger/8 text-danger",
        tone === "success" && "border-success/30 bg-success/8 text-success",
        tone === "info" && "border-info/30 bg-info/8 text-info",
        className,
      )}
    >
      {tone === "error" ? <AlertCircle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
      <div className="min-w-0 break-words">{typeof children === "string" ? tx(children) : children}</div>
    </div>
  );
}
