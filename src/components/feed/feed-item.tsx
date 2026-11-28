"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bookmark, Heart, MessageCircle, Plus, Send, ShoppingBag, Volume2, VolumeX } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { CommentsPanel } from "@/components/social/comments-panel";
import { ImageCarousel, VideoPlayer } from "@/components/social/media";
import { RichCaption } from "@/components/social/rich-caption";
import { TaggedProductList } from "@/components/social/tagged-products";
import { usePostActions } from "@/hooks/use-post-actions";
import { api } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Post } from "@/types";

function ActionButton({
  icon,
  label,
  onClick,
  active,
  activeClass,
}: {
  icon: React.ReactNode;
  label: string | number;
  onClick: () => void;
  active?: boolean;
  activeClass?: string;
}) {
  return (
    <button onClick={onClick} className="group flex flex-col items-center gap-1" aria-pressed={active}>
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition md:bg-surface-2 md:text-fg md:group-hover:bg-surface-3",
          active && activeClass,
        )}
      >
        {icon}
      </span>
      <span className="text-xs font-bold text-white tabular drop-shadow md:text-fg md:drop-shadow-none">{label}</span>
    </button>
  );
}

export function FeedItem({ post, onVisible }: { post: Post; onVisible?: () => void }) {
  const { user, muted, setMuted, requireAuth } = useApp();
  const { t, f } = useI18n();
  const actions = usePostActions(post);
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);
  const [following, setFollowing] = useState(post.followingAuthor);
  const [panel, setPanel] = useState<"comments" | "products" | null>(null);
  const [burst, setBurst] = useState(0);
  const isSelf = user?.id === post.author._id;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      setActive(entry.isIntersecting);
      if (entry.isIntersecting) onVisible?.();
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [onVisible]);

  // Images count as viewed after 2 seconds on screen.
  useEffect(() => {
    if (!active || post.type !== "image") return;
    const t = window.setTimeout(actions.recordView, 2000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, post.type]);

  const follow = () =>
    requireAuth(async () => {
      setFollowing(true);
      await api(`/api/users/${post.author._id}/follow`, { method: "POST" }).catch(() => setFollowing(false));
    });

  const doubleTapLike = () => {
    actions.toggleLike(true);
    setBurst((b) => b + 1);
  };

  const first = post.products[0];

  return (
    <article ref={ref} className="relative flex h-full w-full snap-start snap-always items-center justify-center md:py-5">
      <div className="relative flex h-full w-full items-end justify-center md:w-auto md:gap-4">
        <div className="relative h-full w-full overflow-hidden bg-black md:aspect-[9/16] md:w-auto md:rounded-2xl" onDoubleClick={doubleTapLike}>
          {post.type === "video" ? (
            <VideoPlayer src={post.media[0].url} poster={post.media[0].poster} active={active} onViewed={actions.recordView} />
          ) : (
            <ImageCarousel media={post.media} />
          )}

          {burst > 0 ? (
            <Heart key={burst} className="pointer-events-none absolute top-1/2 left-1/2 size-24 -translate-x-1/2 -translate-y-1/2 animate-pop fill-danger text-danger opacity-90" />
          ) : null}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 space-y-2.5 p-4 pe-20 text-white md:pe-4">
            <Link href={`/u/${post.author.username}`} className="inline-flex items-center gap-2 font-bold hover:underline">
              @{post.author.username}
              {post.author.role === "seller" ? (
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase">{t("feed.shopBadge")}</span>
              ) : null}
            </Link>
            <RichCaption text={post.caption} className="text-sm leading-snug text-white/95" />
            {first ? (
              <button
                onClick={() => setPanel("products")}
                className="flex w-full max-w-sm items-center gap-2.5 rounded-xl bg-white/15 p-2 text-start backdrop-blur-md transition hover:bg-white/25"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={first.images[0]} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span dir="auto" className="block truncate text-[13px] font-semibold">{first.title}</span>
                  <span className="block text-xs font-bold text-accent tabular">{f.dzd(first.price)}</span>
                </span>
                <span className="shrink-0 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-bold text-accent-ink">
                  {post.products.length > 1 ? t("feed.productsCount", { count: post.products.length }) : t("common.view")}
                </span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="absolute end-2.5 bottom-28 flex flex-col items-center gap-4 md:static md:mb-5 md:gap-5">
          <div className="relative mb-2">
            <Link href={`/u/${post.author.username}`} aria-label={t("feed.profileOf", { name: post.author.displayName })}>
              <Avatar src={post.author.avatar} name={post.author.displayName} size={46} className="ring-2 ring-white md:ring-line" />
            </Link>
            {!following && !isSelf ? (
              <button
                onClick={follow}
                className="absolute -bottom-2.5 left-1/2 flex size-5 -translate-x-1/2 items-center justify-center rounded-full bg-accent text-accent-ink"
                aria-label={t("follow.follow")}
              >
                <Plus className="size-3.5" strokeWidth={3} />
              </button>
            ) : null}
          </div>
          <ActionButton
            icon={<Heart className={cn("size-6", actions.liked && "fill-danger text-danger")} />}
            label={f.count(actions.likes)}
            onClick={() => actions.toggleLike()}
            active={actions.liked}
          />
          <ActionButton icon={<MessageCircle className="size-6" />} label={f.count(actions.comments)} onClick={() => setPanel("comments")} />
          <ActionButton
            icon={<Bookmark className={cn("size-6", actions.saved && "fill-warning text-warning")} />}
            label={f.count(actions.saves)}
            onClick={actions.toggleSave}
            active={actions.saved}
          />
          <ActionButton icon={<Send className="size-6 rtl:-scale-x-100" />} label={f.count(actions.shares)} onClick={actions.share} />
          {post.products.length ? (
            <ActionButton icon={<ShoppingBag className="size-6" />} label={t("feed.buy")} onClick={() => setPanel("products")} />
          ) : null}
          {post.type === "video" ? (
            <button
              onClick={() => setMuted(!muted)}
              className="flex size-11 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm md:bg-surface-2 md:text-fg"
              aria-label={muted ? t("feed.unmute") : t("feed.mute")}
            >
              {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
            </button>
          ) : null}
        </div>
      </div>

      <Modal
        open={panel === "comments"}
        onClose={() => setPanel(null)}
        title={t("feed.comments", { count: actions.comments })}
        variant="sheet"
        className="h-[75dvh] md:h-full"
      >
        <CommentsPanel postId={post._id} postAuthorId={post.author._id} onCountChange={(d) => actions.setComments((n) => n + d)} />
      </Modal>
      <Modal open={panel === "products"} onClose={() => setPanel(null)} title={t("feed.productsInVideo")} variant="sheet">
        <TaggedProductList products={post.products} onNavigate={() => setPanel(null)} />
      </Modal>
    </article>
  );
}
