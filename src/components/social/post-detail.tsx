"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bookmark, Heart, MessageCircle, MoreHorizontal, Send, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Menu, MenuItem } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { usePostActions } from "@/hooks/use-post-actions";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { Post } from "@/types";
import { CommentsPanel } from "./comments-panel";
import { FollowButton } from "./follow-button";
import { ImageCarousel, VideoPlayer } from "./media";
import { RichCaption } from "./rich-caption";
import { TaggedProductList } from "./tagged-products";

export function PostDetail({ post }: { post: Post }) {
  const { user, toast } = useApp();
  const { t, f } = useI18n();
  const router = useRouter();
  const actions = usePostActions(post);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const canDelete = user && (user.id === post.author._id || user.role === "admin");

  const remove = async () => {
    setDeleting(true);
    try {
      await api(`/api/posts/${post._id}`, { method: "DELETE" });
      toast(t("post.deleted"));
      router.push(`/u/${post.author.username}`);
      router.refresh();
    } catch (e) {
      toast(errorMessage(e), "error");
      setDeleting(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl md:p-6 lg:p-8">
      <div className="overflow-hidden md:card md:grid md:h-[calc(100dvh-4rem)] md:grid-cols-[minmax(0,1fr)_400px]">
        <div className="aspect-[9/16] max-h-[78dvh] w-full bg-black md:aspect-auto md:h-full md:max-h-none">
          {post.type === "video" ? (
            <VideoPlayer src={post.media[0].url} poster={post.media[0].poster} active onViewed={actions.recordView} showMuteButton className="[&>video]:object-contain" />
          ) : (
            <ImageCarousel media={post.media} fit="contain" />
          )}
        </div>

        <div className="flex min-h-0 flex-col border-line md:border-s">
          <div className="flex items-center gap-3 border-b border-line p-4">
            <Link href={`/u/${post.author.username}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar src={post.author.avatar} name={post.author.displayName} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">{post.author.displayName}</span>
                <span className="block text-xs text-muted">
                  @{post.author.username} · {f.timeAgo(post.createdAt)}
                </span>
              </span>
            </Link>
            <FollowButton userId={post.author._id} initialFollowing={post.followingAuthor} size="sm" />
            {canDelete ? (
              <Menu
                trigger={({ toggle }) => (
                  <button onClick={toggle} className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-fg" aria-label={t("common.options")}>
                    <MoreHorizontal className="size-5" />
                  </button>
                )}
              >
                {(close) => (
                  <MenuItem
                    danger
                    icon={<Trash2 />}
                    onClick={() => {
                      close();
                      setConfirmDelete(true);
                    }}
                  >
                    {t("common.delete")}
                  </MenuItem>
                )}
              </Menu>
            ) : null}
          </div>

          <div className="space-y-4 border-b border-line p-4">
            <RichCaption text={post.caption} clamp={false} className="text-sm leading-relaxed" />
            <div className="flex items-center gap-1">
              <button onClick={() => actions.toggleLike()} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-surface-2" aria-pressed={actions.liked}>
                <Heart className={cn("size-5", actions.liked && "fill-danger text-danger")} /> {f.count(actions.likes)}
              </button>
              <span className="flex items-center gap-1.5 px-2 py-1.5 text-sm font-semibold text-muted">
                <MessageCircle className="size-5" /> {f.count(actions.comments)}
              </span>
              <button onClick={actions.toggleSave} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-surface-2" aria-pressed={actions.saved}>
                <Bookmark className={cn("size-5", actions.saved && "fill-warning text-warning")} /> {f.count(actions.saves)}
              </button>
              <button onClick={actions.share} className="ms-auto flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-surface-2">
                <Send className="size-5 rtl:-scale-x-100" /> {t("post.share")}
              </button>
            </div>
          </div>

          {post.products.length ? (
            <div className="border-b border-line py-2">
              <p className="px-5 pt-2 text-xs font-bold tracking-wide text-muted uppercase">{t("post.taggedProducts")}</p>
              <TaggedProductList products={post.products} />
            </div>
          ) : null}

          <CommentsPanel
            postId={post._id}
            postAuthorId={post.author._id}
            onCountChange={(d) => actions.setComments((n) => n + d)}
            className="min-h-[360px] md:min-h-0"
          />
        </div>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t("post.deleteTitle")}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" onClick={remove} loading={deleting}>
              {t("post.deleteConfirm")}
            </Button>
          </div>
        }
      >
        <p className="p-5 text-sm text-muted">{t("post.deleteBody")}</p>
      </Modal>
    </main>
  );
}
