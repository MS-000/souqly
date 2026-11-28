"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Send, X } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { ChatMessage, SharedProduct, UserSummary } from "@/types";
import { MESSAGES_CHANGED } from "./conversation-list";

const POLL_MS = 4000;

function useDayLabel() {
  const { t, f } = useI18n();
  return (iso: string) => {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return t("messages.today");
    if (d.toDateString() === yesterday.toDateString()) return t("messages.yesterday");
    return f.longDay(d);
  };
}

function ProductBubble({ product, mine }: { product: SharedProduct; mine: boolean }) {
  const { f } = useI18n();
  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn("flex w-64 max-w-full items-center gap-3 rounded-xl p-2", mine ? "bg-black/15 hover:bg-black/25" : "bg-surface-3 hover:bg-line")}
    >
      <img src={product.images[0]} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
      <span className="min-w-0">
        <span className="line-clamp-2 text-[13px] leading-snug font-semibold">{product.title}</span>
        <span className="text-xs font-bold tabular">{f.dzd(product.price)}</span>
      </span>
    </Link>
  );
}

export function ChatThread({
  conversationId,
  other,
  initial,
  attachment: initialAttachment,
}: {
  conversationId: string;
  other: UserSummary;
  initial: { items: ChatMessage[]; hasMore: boolean };
  attachment: SharedProduct | null;
}) {
  const { user, toast, refreshCounts } = useApp();
  const { t, f } = useI18n();
  const dayLabel = useDayLabel();
  const router = useRouter();
  const [messages, setMessages] = useState(initial.items);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState(initialAttachment);
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);
  const restoreFrom = useRef<number | null>(null);
  const lastId = messages[messages.length - 1]?._id;

  const markRead = useCallback(() => {
    api(`/api/conversations/${conversationId}/read`, { method: "POST" })
      .then(() => {
        refreshCounts();
        window.dispatchEvent(new Event(MESSAGES_CHANGED));
      })
      .catch(() => undefined);
  }, [conversationId, refreshCounts]);

  useEffect(() => {
    markRead();
    input.current?.focus();
  }, [markRead]);

  // Poll for new messages while the tab is visible.
  useEffect(() => {
    const id = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await api<{ items: ChatMessage[] }>(`/api/conversations/${conversationId}/messages${lastId ? `?after=${lastId}` : ""}`);
        if (res.items.length) {
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m._id));
            return [...prev, ...res.items.filter((m) => !seen.has(m._id))];
          });
          if (res.items.some((m) => m.sender !== user?.id)) markRead();
        }
      } catch {
        // Next tick retries.
      }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [conversationId, lastId, user?.id, markRead]);

  // Keep the view pinned to the bottom for new messages; keep position when older ones are prepended.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (restoreFrom.current !== null) {
      el.scrollTop = el.scrollHeight - restoreFrom.current;
      restoreFrom.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const loadOlder = async () => {
    if (!messages[0]) return;
    setLoadingOlder(true);
    try {
      const res = await api<{ items: ChatMessage[]; hasMore: boolean }>(`/api/conversations/${conversationId}/messages?before=${messages[0]._id}`);
      restoreFrom.current = (scroller.current?.scrollHeight ?? 0) - (scroller.current?.scrollTop ?? 0);
      setMessages((prev) => [...res.items, ...prev]);
      setHasMore(res.hasMore);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setLoadingOlder(false);
    }
  };

  const send = async () => {
    const body = text.trim();
    if ((!body && !attachment) || sending) return;
    setSending(true);
    try {
      const { message } = await api<{ message: ChatMessage }>(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        body: { body, productId: attachment?._id ?? null },
      });
      stickToBottom.current = true;
      setMessages((prev) => (prev.some((m) => m._id === message._id) ? prev : [...prev, message]));
      setText("");
      if (attachment) router.replace(`/messages/${conversationId}`, { scroll: false });
      setAttachment(null);
      if (input.current) input.current.style.height = "";
      window.dispatchEvent(new Event(MESSAGES_CHANGED));
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setSending(false);
      input.current?.focus();
    }
  };

  const lastMine = [...messages].reverse().find((m) => m.sender === user?.id);

  return (
    <section className="flex min-h-0 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 md:h-16 md:px-5">
        <Link href="/messages" className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg md:hidden" aria-label={t("messages.backToList")}>
          <ArrowLeft className="size-5 rtl:-scale-x-100" />
        </Link>
        <Link href={`/u/${other.username}`} className="flex min-w-0 items-center gap-3">
          <Avatar src={other.avatar} name={other.displayName} size={38} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{other.displayName}</span>
            <span className="block truncate text-xs text-muted">
              @{other.username}
              {other.role === "seller" ? ` · ${t("messages.shop")}` : ""}
            </span>
          </span>
        </Link>
      </header>

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4 md:px-6"
        aria-live="polite"
      >
        {hasMore ? (
          <div className="mb-3 flex justify-center">
            <Button variant="ghost" size="sm" onClick={loadOlder} loading={loadingOlder}>
              {t("messages.older")}
            </Button>
          </div>
        ) : null}
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Avatar src={other.avatar} name={other.displayName} size={72} />
            <p className="mt-3 font-bold">{other.displayName}</p>
            <p className="mt-1 max-w-xs text-sm text-muted">{t("messages.firstMessage")}</p>
          </div>
        ) : null}
        {messages.map((m, i) => {
          const mine = m.sender === user?.id;
          const prev = messages[i - 1];
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const grouped = prev && !newDay && prev.sender === m.sender;
          return (
            <Fragment key={m._id}>
              {newDay ? (
                <p className="py-3 text-center text-[11px] font-semibold tracking-wide text-subtle uppercase first-letter:uppercase">{dayLabel(m.createdAt)}</p>
              ) : null}
              <div className={cn("flex", mine ? "justify-end" : "justify-start", !grouped && "pt-1.5")}>
                <div className={cn("flex max-w-[80%] flex-col gap-1.5 md:max-w-[65%]", mine ? "items-end" : "items-start")}>
                  <div
                    className={cn(
                      "space-y-2 rounded-2xl px-3.5 py-2 text-[14.5px] leading-snug",
                      mine ? "rounded-ee-md bg-accent text-accent-ink" : "rounded-es-md bg-surface-2 text-fg",
                    )}
                  >
                    {m.product ? <ProductBubble product={m.product} mine={mine} /> : null}
                    {m.body ? <p dir="auto" className="break-words whitespace-pre-line">{m.body}</p> : null}
                    <p className={cn("text-end text-[10.5px]", mine ? "text-accent-ink/70" : "text-subtle")}>{f.time(m.createdAt)}</p>
                  </div>
                  {mine && m._id === lastMine?._id && m.readAt ? <span className="text-[11px] text-subtle">{t("messages.seen")}</span> : null}
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>

      <div className="shrink-0 border-t border-line p-3">
        {attachment ? (
          <div className="mb-2 flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-2">
            <img src={attachment.images[0]} alt="" className="size-10 rounded-lg object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{attachment.title}</span>
              <span className="text-xs text-muted tabular">{t("messages.attachmentHint", { price: f.dzd(attachment.price) })}</span>
            </span>
            <button onClick={() => setAttachment(null)} className="rounded-lg p-1.5 text-muted hover:text-fg" aria-label={t("messages.removeProduct")}>
              <X className="size-4" />
            </button>
          </div>
        ) : null}
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            ref={input}
            value={text}
            rows={1}
            maxLength={1000}
            onChange={(e) => {
              setText(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={attachment ? t("messages.placeholderProduct") : t("messages.placeholder")}
            aria-label={t("messages.message")}
            dir="auto"
            className="max-h-[120px] min-h-11 flex-1 resize-none rounded-2xl border border-line bg-surface-2 px-4 py-2.5 text-sm placeholder:text-subtle focus:border-accent focus:outline-none"
          />
          <Button type="submit" size="icon" className="size-11 rounded-full" disabled={!text.trim() && !attachment} loading={sending} aria-label={t("messages.send")}>
            {!sending ? <Send className="size-4 rtl:-scale-x-100" /> : null}
          </Button>
        </form>
      </div>
    </section>
  );
}
