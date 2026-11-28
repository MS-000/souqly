"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types";

type Counts = { cart: number; notifications: number; messages: number };
type Toast = { id: number; message: string; tone: "success" | "error" | "info" };

type AppContextValue = {
  user: SessionUser | null;
  counts: Counts;
  refreshCounts: () => void;
  setCartCount: (n: number) => void;
  toast: (message: string, tone?: Toast["tone"]) => void;
  /** Runs `action` when signed in; otherwise sends the visitor to the login page and back. */
  requireAuth: (action: () => void) => void;
  muted: boolean;
  setMuted: (m: boolean) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { tx } = useI18n();
  const [counts, setCounts] = useState<Counts>({ cart: 0, notifications: 0, messages: 0 });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [muted, setMuted] = useState(true);
  const toastId = useRef(0);

  const refreshCounts = useCallback(() => {
    if (!user) return;
    api<Counts>("/api/me/counts")
      .then(setCounts)
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts, pathname]);

  useEffect(() => {
    if (!user) return;
    const id = window.setInterval(refreshCounts, 60_000);
    return () => window.clearInterval(id);
  }, [user, refreshCounts]);

  const toast = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const requireAuth = useCallback(
    (action: () => void) => {
      if (user) return action();
      router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    },
    [user, router],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      counts,
      refreshCounts,
      setCartCount: (cart) => setCounts((c) => ({ ...c, cart })),
      toast,
      requireAuth,
      muted,
      setMuted,
    }),
    [user, counts, refreshCounts, toast, requireAuth, muted],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex max-w-md animate-slide-up items-center gap-2.5 rounded-xl border border-line bg-surface-3 px-4 py-3 text-sm font-medium shadow-pop",
            )}
          >
            {t.tone === "success" ? (
              <CheckCircle2 className="size-4 shrink-0 text-success" />
            ) : t.tone === "error" ? (
              <AlertCircle className="size-4 shrink-0 text-danger" />
            ) : (
              <Info className="size-4 shrink-0 text-info" />
            )}
            {tx(t.message)}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
