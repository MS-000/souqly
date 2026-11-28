"use client";
/* eslint-disable @next/next/no-img-element */

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Clock, Hash, LayoutGrid, Search, Store, User, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";

type Suggestion = { type: "product" | "shop" | "user" | "tag" | "category"; label: string; sublabel?: string; href: string; image?: string };

const RECENT_KEY = "souqly:recent-searches";

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveRecentSearch(q: string) {
  const term = q.trim();
  if (!term) return;
  const next = [term, ...readRecent().filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

const ICONS = { product: LayoutGrid, shop: Store, user: User, tag: Hash, category: LayoutGrid };

export function SearchBar({ defaultValue = "", autoFocus = false, className }: { defaultValue?: string; autoFocus?: boolean; className?: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [q, setQ] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [highlight, setHighlight] = useState(-1);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => setRecent(readRecent()), [open]);

  useEffect(() => {
    if (q.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      api<{ items: Suggestion[] }>(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => setSuggestions(r.items))
        .catch(() => undefined);
    }, 180);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => !wrapper.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const submit = (term: string) => {
    if (!term.trim()) return;
    saveRecentSearch(term);
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(term.trim())}${term.trim().startsWith("#") ? "&type=posts" : ""}`);
  };

  const go = (s: Suggestion) => {
    saveRecentSearch(s.label);
    setOpen(false);
    router.push(s.href);
  };

  const showRecent = q.trim().length < 2;
  const list = showRecent ? [] : suggestions;

  return (
    <div ref={wrapper} className={cn("relative", className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (highlight >= 0 && list[highlight]) go(list[highlight]);
          else submit(q);
        }}
      >
        <Search className="pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setHighlight(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setHighlight((h) => Math.min(h + 1, list.length - 1));
            if (e.key === "ArrowUp") setHighlight((h) => Math.max(h - 1, -1));
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={t("search.placeholder")}
          aria-label={t("common.search")}
          dir="auto"
          className="h-12 w-full rounded-xl border border-line bg-surface-2 ps-11 pe-10 text-[15px] placeholder:text-subtle focus:border-accent focus:outline-none"
        />
        {q ? (
          <button type="button" onClick={() => setQ("")} className="absolute end-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg" aria-label={t("search.clear")}>
            <X className="size-4" />
          </button>
        ) : null}
      </form>

      {open && (list.length > 0 || (showRecent && recent.length > 0)) ? (
        <div className="absolute inset-x-0 top-full z-50 mt-2 animate-fade-in overflow-hidden rounded-xl border border-line bg-surface-2 py-1.5 shadow-pop">
          {showRecent ? (
            <>
              <div className="flex items-center justify-between px-4 py-1.5 text-xs font-bold text-muted">
                {t("search.recent")}
                <button
                  onClick={() => {
                    localStorage.removeItem(RECENT_KEY);
                    setRecent([]);
                  }}
                  className="font-semibold hover:text-fg"
                >
                  {t("search.clear")}
                </button>
              </div>
              {recent.map((r) => (
                <button key={r} onClick={() => submit(r)} className="flex w-full items-center gap-3 px-4 py-2 text-start text-sm hover:bg-surface-3">
                  <Clock className="size-4 text-subtle" /> {r}
                </button>
              ))}
            </>
          ) : (
            list.map((s, i) => {
              const Icon = ICONS[s.type];
              return (
                <button
                  key={s.type + s.href}
                  onClick={() => go(s)}
                  onMouseEnter={() => setHighlight(i)}
                  className={cn("flex w-full items-center gap-3 px-4 py-2 text-start", i === highlight && "bg-surface-3")}
                >
                  {s.image ? (
                    <img src={s.image} alt="" className={cn("size-9 object-cover", s.type === "user" ? "rounded-full" : "rounded-lg")} />
                  ) : (
                    <span className="flex size-9 items-center justify-center rounded-lg bg-surface-3 text-muted">
                      <Icon className="size-4" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{s.label}</span>
                    {s.sublabel ? <span className="block truncate text-xs text-muted">{s.sublabel}</span> : null}
                  </span>
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
