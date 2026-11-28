"use client";

import { Languages } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { LOCALES } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** Segmented FR | ع control; `compact` renders a single toggle button. */
export function LanguageSwitcher({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { locale, setLocale, t } = useI18n();

  if (compact) {
    return (
      <button
        onClick={() => setLocale(locale === "ar" ? "fr" : "ar")}
        className={cn("inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-muted hover:bg-surface hover:text-fg", className)}
        aria-label={t("nav.language")}
      >
        <Languages className="size-4" />
        {t("lang.switchTo")}
      </button>
    );
  }

  return (
    <div role="radiogroup" aria-label={t("nav.language")} className={cn("inline-flex rounded-xl border border-line bg-surface-2 p-1", className)}>
      {LOCALES.map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={locale === l}
          onClick={() => setLocale(l)}
          lang={l}
          className={cn(
            "rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors",
            locale === l ? "bg-fg text-bg" : "text-muted hover:text-fg",
          )}
        >
          {t(`lang.${l}`)}
        </button>
      ))}
    </div>
  );
}
