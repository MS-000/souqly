"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { EmptyState, Stars } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Paginated, Review } from "@/types";

type ReviewWithProduct = Review & { product?: { title: string; slug: string; images: string[] } };

export function ReviewList({
  initial,
  endpoint,
  canReview = false,
  productId,
  showProduct = false,
}: {
  initial: Paginated<ReviewWithProduct>;
  endpoint?: string;
  canReview?: boolean;
  productId?: string;
  showProduct?: boolean;
}) {
  const { toast } = useApp();
  const { t, f } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(canReview);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const more = async () => {
    if (!endpoint) return;
    setLoading(true);
    try {
      const res = await api<Paginated<ReviewWithProduct>>(`${endpoint}?page=${page + 1}`);
      setItems((prev) => [...prev, ...res.items]);
      setPage(page + 1);
      setHasMore(res.hasMore);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError(t("v.chooseRating"));
    setSending(true);
    setError(null);
    try {
      const { review } = await api<{ review: Review }>(`/api/products/${productId}/reviews`, { method: "POST", body: { rating, comment } });
      setItems((prev) => [review, ...prev]);
      setShowForm(false);
      toast(t("reviews.thanks"));
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      {showForm && productId ? (
        <form onSubmit={submit} className="card space-y-3 p-4">
          <p className="text-sm font-bold">{t("reviews.yourReview")}</p>
          <div className="flex gap-1" role="radiogroup" aria-label={t("reviews.rating")}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} role="radio" aria-checked={rating === n} aria-label={t("reviews.star", { n })}>
                <Star className={cn("size-7", n <= rating ? "fill-warning text-warning" : "text-line-strong")} />
              </button>
            ))}
          </div>
          <Textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder={t("reviews.placeholder")} />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" loading={sending}>
            {t("reviews.publish")}
          </Button>
        </form>
      ) : null}

      {items.length === 0 ? (
        <EmptyState title={t("reviews.none")} description={t("reviews.noneDesc")} className="py-8" />
      ) : (
        <ul className="divide-y divide-line">
          {items.map((r) => (
            <li key={r._id} className="flex gap-3 py-4">
              <Avatar src={r.user.avatar} name={r.user.displayName} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="text-sm font-bold">{r.user.displayName}</span>
                  <Stars value={r.rating} size={12} />
                  <span className="text-xs text-subtle">{f.timeAgo(r.createdAt)}</span>
                </div>
                {showProduct && r.product ? (
                  <Link href={`/products/${r.product.slug}`} className="mt-0.5 block truncate text-xs text-muted hover:text-fg">
                    {r.product.title}
                  </Link>
                ) : null}
                {r.comment ? <p dir="auto" className="mt-1.5 text-sm leading-relaxed text-fg/90">{r.comment}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      {hasMore ? (
        <Button variant="ghost" className="w-full" onClick={more} loading={loading}>
          {t("reviews.more")}
        </Button>
      ) : null}
    </div>
  );
}
