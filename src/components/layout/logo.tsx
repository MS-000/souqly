"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--color-accent)" />
      <path
        d="M10.5 12.5h11l-1 10.2a1.5 1.5 0 0 1-1.5 1.3h-6a1.5 1.5 0 0 1-1.5-1.3l-1-10.2Z"
        fill="var(--color-accent-ink)"
      />
      <path d="M13 12.5V11a3 3 0 0 1 6 0v1.5" stroke="var(--color-accent-ink)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="m14.6 16.4 3.4 1.9-3.4 1.9v-3.8Z" fill="var(--color-accent)" />
    </svg>
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", className)} aria-label={t("nav.homeAria")}>
      <LogoMark />
      {!compact ? <span className="text-[19px] font-extrabold tracking-tight">souqly</span> : null}
    </Link>
  );
}
