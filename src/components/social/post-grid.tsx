"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, Images, Play, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import type { Paginated, Post } from "@/types";
import { MediaThumb } from "./media";

export function PostTile({ post }: { post: Post }) {
  const { f } = useI18n();
  return (
    <Link href={`/posts/${post._id}`} className="group relative block aspect-[3/4] overflow-hidden rounded-lg bg-surface-2">
      <MediaThumb media={post.media[0]} className="transition duration-300 group-hover:scale-[1.03]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      <div className="absolute end-2 top-2 flex gap-1 text-white drop-shadow">
        {post.products.length ? <ShoppingBag className="size-4" /> : null}
        {post.type === "video" ? <Play className="size-4 fill-white" /> : post.media.length > 1 ? <Images className="size-4" /> : null}
      </div>
      <span className="absolute start-2 bottom-2 inline-flex items-center gap-1 text-xs font-bold text-white tabular drop-shadow">
        <Heart className="size-3.5" /> {f.count(post.likesCount)}
      </span>
    </Link>
  );
}

/** Grid that pages through a posts endpoint returning Paginated<Post>. */
export function PostGrid({
  initial,
  endpoint,
  emptyTitle,
  emptyDescription,
}: {
  initial: Paginated<Post>;
  endpoint?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const { t } = useI18n();
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const more = async () => {
    if (!endpoint) return;
    setLoading(true);
    setError(null);
    try {
      const sep = endpoint.includes("?") ? "&" : "?";
      const res = await api<Paginated<Post>>(`${endpoint}${sep}page=${page + 1}`);
      setItems((prev) => [...prev, ...res.items]);
      setPage(res.page);
      setHasMore(res.hasMore);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) return <EmptyState title={emptyTitle ?? t("profile.emptyPosts")} description={emptyDescription} />;

  return (
    <>
      <div className="grid grid-cols-3 gap-1 sm:gap-2 lg:grid-cols-4">
        {items.map((p) => (
          <PostTile key={p._id} post={p} />
        ))}
      </div>
      {error ? <p className="mt-4 text-center text-sm text-danger">{error}</p> : null}
      {hasMore && endpoint ? (
        <div className="mt-6 flex justify-center">
          <Button variant="secondary" onClick={more} loading={loading}>
            {t("common.loadMore")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
