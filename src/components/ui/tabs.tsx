"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tab = { value: string; label: ReactNode; href?: string; count?: number };

export function Tabs({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Tab[];
  value: string;
  onChange?: (value: string) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("no-scrollbar flex gap-1 overflow-x-auto border-b border-line", className)}>
      {tabs.map((tab) => {
        const active = tab.value === value;
        const cls = cn(
          "relative -mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-3 text-sm font-semibold transition-colors",
          active ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg",
        );
        const content = (
          <>
            {tab.label}
            {tab.count !== undefined ? <span className="tabular text-xs text-subtle">{tab.count}</span> : null}
          </>
        );
        return tab.href ? (
          <Link key={tab.value} href={tab.href} role="tab" aria-selected={active} className={cls} scroll={false}>
            {content}
          </Link>
        ) : (
          <button key={tab.value} role="tab" aria-selected={active} className={cls} onClick={() => onChange?.(tab.value)}>
            {content}
          </button>
        );
      })}
    </div>
  );
}

export function Chips({
  items,
  value,
  onChange,
  className,
}: {
  items: { value: string; label: string; href?: string }[];
  value: string;
  onChange?: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("no-scrollbar flex gap-2 overflow-x-auto", className)}>
      {items.map((item) => {
        const active = item.value === value;
        const cls = cn(
          "shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
          active ? "border-fg bg-fg text-bg" : "border-line bg-surface-2 text-muted hover:border-line-strong hover:text-fg",
        );
        return item.href ? (
          <Link key={item.value} href={item.href} className={cls} scroll={false}>
            {item.label}
          </Link>
        ) : (
          <button key={item.value} className={cls} onClick={() => onChange?.(item.value)}>
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
