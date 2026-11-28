"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Trash2, X } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Comment, Paginated } from "@/types";

type Props = { postId: string; postAuthorId: string; onCountChange?: (delta: number) => void; className?: string };

export function CommentsPanel({ postId, postAuthorId, onCountChange, className }: Props) {
  const { user, requireAuth, toast } = useApp();
  const { t, f } = useI18n();
  const [items, setItems] = useState<Comment[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [sending, setSending] = useState(false);
  const [replies, setReplies] = useState<Record<string, Comment[]>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api<Paginated<Comment>>(`/api/posts/${postId}/comments?page=${p}`);
        setItems((prev) => (p === 1 ? res.items : [...prev, ...res.items]));
        setHasMore(res.hasMore);
        setPage(p);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [postId],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const loadReplies = async (comment: Comment) => {
    try {
      const res = await api<Paginated<Comment>>(`/api/posts/${postId}/comments?parent=${comment._id}`);
      setReplies((r) => ({ ...r, [comment._id]: res.items }));
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    requireAuth(async () => {
      if (!body.trim()) return;
      setSending(true);
      try {
        const { comment } = await api<{ comment: Comment }>(`/api/posts/${postId}/comments`, {
          method: "POST",
          body: { body, parentId: replyTo?._id ?? null },
        });
        if (comment.parent) {
          setReplies((r) => ({ ...r, [comment.parent!]: [...(r[comment.parent!] ?? []), comment] }));
          setItems((list) => list.map((c) => (c._id === comment.parent ? { ...c, repliesCount: c.repliesCount + 1 } : c)));
        } else {
          setItems((list) => [comment, ...list]);
        }
        onCountChange?.(1);
        setBody("");
        setReplyTo(null);
      } catch (err) {
        toast(errorMessage(err), "error");
      } finally {
        setSending(false);
      }
    });
  };

  const remove = async (comment: Comment) => {
    try {
      const { removed } = await api<{ removed: number }>(`/api/comments/${comment._id}`, { method: "DELETE" });
      if (comment.parent) {
        setReplies((r) => ({ ...r, [comment.parent!]: (r[comment.parent!] ?? []).filter((c) => c._id !== comment._id) }));
        setItems((list) => list.map((c) => (c._id === comment.parent ? { ...c, repliesCount: Math.max(0, c.repliesCount - 1) } : c)));
      } else {
        setItems((list) => list.filter((c) => c._id !== comment._id));
      }
      onCountChange?.(-removed);
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  };

  const renderComment = (c: Comment, isReply = false) => {
    const canDelete = user && (user.id === c.author._id || user.id === postAuthorId);
    return (
      <div key={c._id} className={cn("flex gap-3", isReply && "mt-3")}>
        <Link href={`/u/${c.author.username}`} className="shrink-0">
          <Avatar src={c.author.avatar} name={c.author.displayName} size={isReply ? 28 : 34} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <Link href={`/u/${c.author.username}`} className="truncate text-[13px] font-bold hover:underline">
              {c.author.displayName}
            </Link>
            {c.author._id === postAuthorId ? <span className="text-[11px] font-semibold text-accent">{t("post.author")}</span> : null}
            <span className="shrink-0 text-xs text-subtle">{f.timeAgo(c.createdAt)}</span>
          </div>
          <p dir="auto" className="mt-0.5 text-sm break-words whitespace-pre-line">{c.body}</p>
          <div className="mt-1 flex items-center gap-4 text-xs font-semibold text-muted">
            <button
              onClick={() =>
                requireAuth(() => {
                  setReplyTo(isReply ? items.find((x) => x._id === c.parent) ?? c : c);
                  setBody(isReply ? `@${c.author.username} ` : "");
                  inputRef.current?.focus();
                })
              }
              className="hover:text-fg"
            >
              {t("comments.reply")}
            </button>
            {canDelete ? (
              <button onClick={() => remove(c)} className="inline-flex items-center gap-1 hover:text-danger" aria-label={t("comments.deleteAria")}>
                <Trash2 className="size-3.5" />
              </button>
            ) : null}
          </div>
          {!isReply && c.repliesCount > 0 && !replies[c._id] ? (
            <button onClick={() => loadReplies(c)} className="mt-2 text-xs font-semibold text-muted hover:text-fg">
              {t("comments.viewReplies", { count: c.repliesCount })}
            </button>
          ) : null}
          {!isReply ? replies[c._id]?.map((r) => renderComment(r, true)) : null}
        </div>
      </div>
    );
  };

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {loading && items.length === 0 ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
          ))
        ) : error ? (
          <div className="py-8 text-center text-sm text-danger">
            {error}{" "}
            <button onClick={() => load(1)} className="font-semibold underline">
              {t("common.retry")}
            </button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState title={t("comments.none")} description={t("comments.startConversation")} className="py-10" />
        ) : (
          items.map((c) => renderComment(c))
        )}
        {hasMore ? (
          <Button variant="ghost" size="sm" className="w-full" loading={loading} onClick={() => load(page + 1)}>
            {t("comments.more")}
          </Button>
        ) : null}
      </div>
      <form onSubmit={submit} className="border-t border-line p-3">
        {replyTo ? (
          <div className="mb-2 flex items-center justify-between rounded-lg bg-surface-2 px-3 py-1.5 text-xs text-muted">
            <span>
              {t("comments.replyingTo")} <strong className="text-fg">{replyTo.author.displayName}</strong>
            </span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label={t("comments.cancelReply")}>
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          {user ? <Avatar src={user.avatar} name={user.displayName} size={32} /> : null}
          <input
            ref={inputRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={500}
            placeholder={user ? t("comments.placeholder") : t("comments.placeholderGuest")}
            onFocus={() => !user && requireAuth(() => undefined)}
            className="h-10 min-w-0 flex-1 rounded-full border border-line bg-surface-2 px-4 text-sm placeholder:text-subtle focus:border-accent focus:outline-none"
          />
          <Button type="submit" size="icon" className="rounded-full" disabled={!body.trim()} loading={sending} aria-label={t("comments.publish")}>
            {!sending ? <Send className="size-4" /> : null}
          </Button>
        </div>
      </form>
    </div>
  );
}
