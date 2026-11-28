"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** "sheet" slides up from the bottom on mobile and is a side panel on desktop. */
  variant?: "center" | "sheet";
  className?: string;
};

export function Modal({ open, onClose, title, children, footer, variant = "center", className }: Props) {
  const { t } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const previous = document.activeElement as HTMLElement | null;
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex animate-fade-in">
      <button aria-label={t("common.close")} className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          "relative flex flex-col bg-surface shadow-pop outline-none",
          variant === "center"
            ? "m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg animate-slide-up rounded-2xl border border-line"
            : "mt-auto max-h-[85dvh] w-full animate-slide-up rounded-t-2xl border-t border-line md:mt-0 md:ms-auto md:h-full md:max-h-none md:w-[440px] md:rounded-none md:border-t-0 md:border-s",
          className,
        )}
      >
        {title ? (
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <h2 className="text-base font-bold">{title}</h2>
            <button onClick={onClose} className="-me-2 rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label={t("common.close")}>
              <X className="size-5" />
            </button>
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer ? <div className="border-t border-line px-5 py-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
