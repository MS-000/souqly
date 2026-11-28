"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/misc";
import { api } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/types";

/** Fired by the chat thread after sending or reading, so the inbox refreshes immediately. */
export const MESSAGES_CHANGED = "souqly:messages-changed";

export function ConversationList({ initial }: { initial: ConversationSummary[] }) {
  const pathname = usePathname();
  const { user } = useApp();
  const { t, f } = useI18n();
  const [items, setItems] = useState(initial);
  const activeId = pathname.startsWith("/messages/") ? pathname.split("/")[2] : null;

  const refresh = useCallback(() => {
    api<{ items: ConversationSummary[] }>("/api/conversations")
      .then((r) => setItems(r.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => !document.hidden && refresh(), 8000);
    window.addEventListener(MESSAGES_CHANGED, refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(MESSAGES_CHANGED, refresh);
    };
  }, [refresh]);

  return (
    <aside className={cn("min-h-0 flex-col border-line md:flex md:border-e", activeId ? "hidden" : "flex")}>
      <div className="flex h-14 shrink-0 items-center border-b border-line px-4 md:h-16">
        <h1 className="text-lg font-extrabold tracking-tight">{t("messages.title")}</h1>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <EmptyState
            icon={<MessageCircle className="size-6" />}
            title={t("messages.listEmptyTitle")}
            description={t("messages.listEmptyDesc")}
          />
        ) : (
          <ul>
            {items.map((c) => {
              const mine = c.lastMessage?.sender === user?.id;
              return (
                <li key={c._id}>
                  <Link
                    href={`/messages/${c._id}`}
                    className={cn("flex items-center gap-3 px-4 py-3 transition hover:bg-surface", c._id === activeId && "bg-surface-2 hover:bg-surface-2")}
                  >
                    <Avatar src={c.other.avatar} name={c.other.displayName} size={48} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-sm", c.unread ? "font-extrabold" : "font-semibold")}>{c.other.displayName}</span>
                        {c.lastMessageAt ? <span className="shrink-0 text-[11px] text-subtle">{f.timeAgo(c.lastMessageAt)}</span> : null}
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span dir="auto" className={cn("truncate text-[13px]", c.unread ? "font-semibold text-fg" : "text-muted")}>
                          {mine ? t("messages.you") : ""}
                          {c.lastMessage?.body || t("messages.sharedProduct")}
                        </span>
                        {c.unread ? (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-ink tabular">
                            {c.unread}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
