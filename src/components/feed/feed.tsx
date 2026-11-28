"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Search, Users } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { Spinner } from "@/components/ui/spinner";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Paginated, Post } from "@/types";
import { FeedItem } from "./feed-item";

export function Feed({ initial, tab }: { initial: Paginated<Post>; tab: "foryou" | "following" }) {
  const { user } = useApp();
  const { t } = useI18n();
  const [posts, setPosts] = useState(initial.items);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const res = await api<Paginated<Post>>(`/api/posts?tab=${tab}&page=${page + 1}`);
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p._id));
        return [...prev, ...res.items.filter((p) => !seen.has(p._id))];
      });
      setPage(res.page);
      setHasMore(res.hasMore);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [hasMore, page, tab]);

  const tabs = (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-center gap-6 pt-[max(env(safe-area-inset-top),14px)] text-[15px] font-bold">
      {(
        [
          { value: "following", label: t("feed.following"), href: "/?tab=following" },
          { value: "foryou", label: t("feed.forYou"), href: "/" },
        ] as const
      ).map((t) => (
        <Link
          key={t.value}
          href={t.href}
          className={cn(
            "pointer-events-auto relative pb-1.5 drop-shadow-md transition-colors",
            t.value === tab ? "text-white after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded after:bg-white" : "text-white/60 hover:text-white",
          )}
        >
          {t.label}
        </Link>
      ))}
      <Link href="/search" className="pointer-events-auto absolute end-4 text-white drop-shadow-md md:hidden" aria-label={t("common.search")}>
        <Search className="size-6" />
      </Link>
    </div>
  );

  const empty =
    tab === "following" ? (
      <EmptyState
        icon={<Users className="size-6" />}
        title={user ? t("feed.emptyFollowingTitle") : t("feed.guestFollowingTitle")}
        description={user ? t("feed.emptyFollowingDesc") : t("feed.guestFollowingDesc")}
        action={
          <Link href={user ? "/discover" : "/login?next=/?tab=following"} className={buttonClass()}>
            {user ? t("feed.discoverAccounts") : t("nav.login")}
          </Link>
        }
      />
    ) : (
      <EmptyState title={t("feed.emptyTitle")} description={t("feed.emptyDesc")} />
    );

  return (
    <div className="relative h-[calc(100dvh-4rem)] bg-black md:h-dvh md:bg-bg">
      {tabs}
      <div className="no-scrollbar h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain">
        {posts.length === 0 ? (
          <div className="flex h-full items-center justify-center">{empty}</div>
        ) : (
          posts.map((post, i) => (
            <div key={post._id} className="h-full">
              <FeedItem post={post} onVisible={i >= posts.length - 2 ? loadMore : undefined} />
            </div>
          ))
        )}
        {loading ? (
          <div className="flex h-24 items-center justify-center text-muted">
            <Spinner />
          </div>
        ) : null}
        {error ? (
          <div className="flex h-24 flex-col items-center justify-center gap-2 text-sm text-danger">
            {error}
            <button onClick={loadMore} className="font-semibold underline">
              {t("common.retry")}
            </button>
          </div>
        ) : null}
        {!hasMore && posts.length > 0 ? (
          <div className="flex h-24 snap-end items-center justify-center text-sm text-muted">{t("feed.upToDate")}</div>
        ) : null}
      </div>
    </div>
  );
}
