"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, Heart, MessageCircle, Package, Reply, Star, UserPlus, Wallet, ShoppingBag } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { Chips } from "@/components/ui/tabs";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import type { TKey } from "@/i18n/translator";
import { cn } from "@/lib/utils";
import type { Notification, Paginated } from "@/types";

const ICONS: Record<string, { icon: typeof Bell; className: string }> = {
  follow: { icon: UserPlus, className: "bg-info text-bg" },
  like: { icon: Heart, className: "bg-danger text-white" },
  comment: { icon: MessageCircle, className: "bg-accent text-accent-ink" },
  reply: { icon: Reply, className: "bg-accent text-accent-ink" },
  order_new: { icon: ShoppingBag, className: "bg-warning text-bg" },
  order_update: { icon: Package, className: "bg-warning text-bg" },
  review: { icon: Star, className: "bg-warning text-bg" },
  wallet: { icon: Wallet, className: "bg-surface-3 text-fg" },
};

const FILTERS: { value: string; label: TKey; types: string[] | null }[] = [
  { value: "all", label: "notifications.all", types: null },
  { value: "social", label: "notifications.social", types: ["follow", "like", "comment", "reply"] },
  { value: "orders", label: "notifications.orders", types: ["order_new", "order_update", "review"] },
  { value: "wallet", label: "notifications.wallet", types: ["wallet"] },
];

export function NotificationList({ initial }: { initial: Paginated<Notification> }) {
  const router = useRouter();
  const { refreshCounts, toast } = useApp();
  const { t, tx, f } = useI18n();
  const render = (n: Notification) => (n.key ? tx(`notif.${n.key}`, n.params) : n.text);
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all");

  const types = FILTERS.find((f) => f.value === filter)?.types;
  const visible = types ? items.filter((n) => types.includes(n.type)) : items;
  const unread = items.filter((n) => !n.read).length;

  const markAll = async () => {
    try {
      await api("/api/notifications", { method: "PATCH" });
      setItems((list) => list.map((n) => ({ ...n, read: true })));
      refreshCounts();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  const open = async (n: Notification) => {
    if (!n.read) {
      setItems((list) => list.map((x) => (x._id === n._id ? { ...x, read: true } : x)));
      api(`/api/notifications/${n._id}`, { method: "PATCH" }).then(refreshCounts).catch(() => undefined);
    }
    if (n.link) router.push(n.link);
  };

  const more = async () => {
    setLoading(true);
    try {
      const res = await api<Paginated<Notification>>(`/api/notifications?page=${page + 1}`);
      setItems((list) => [...list, ...res.items]);
      setPage(page + 1);
      setHasMore(res.hasMore);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="hidden text-2xl font-extrabold tracking-tight md:block">{t("notifications.title")}</h1>
        <Button variant="ghost" size="sm" onClick={markAll} disabled={unread === 0}>
          {t("notifications.markAll")}{unread ? ` (${unread})` : ""}
        </Button>
      </div>
      <Chips className="mb-4" items={FILTERS.map((x) => ({ value: x.value, label: t(x.label) }))} value={filter} onChange={setFilter} />
      {visible.length === 0 ? (
        <EmptyState icon={<Bell className="size-6" />} title={t("notifications.emptyTitle")} description={t("notifications.emptyDesc")} />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {visible.map((n) => {
            const meta = ICONS[n.type] ?? { icon: Bell, className: "bg-surface-3 text-fg" };
            return (
              <li key={n._id}>
                <button onClick={() => open(n)} className={cn("flex w-full items-start gap-3 p-4 text-start transition hover:bg-surface-2", !n.read && "bg-accent/[0.04]")}>
                  <span className="relative shrink-0">
                    {n.actor ? <Avatar src={n.actor.avatar} name={n.actor.displayName} size={44} /> : <span className="flex size-11 items-center justify-center rounded-full bg-surface-3"><meta.icon className="size-5" /></span>}
                    <span className={cn("absolute -end-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-surface", meta.className)}>
                      <meta.icon className="size-2.5" strokeWidth={3} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-sm", !n.read && "font-semibold")}>{render(n)}</span>
                    <span className="mt-0.5 block text-xs text-subtle">{f.timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.read ? <span className="mt-2 size-2.5 shrink-0 rounded-full bg-accent" aria-label={t("notifications.unread")} /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {hasMore ? (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" onClick={more} loading={loading}>
            {t("notifications.older")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
