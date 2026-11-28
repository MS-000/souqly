"use client";

import { useState } from "react";
import { useApp } from "@/components/providers/app-provider";
import { useI18n } from "@/i18n/client";
import { api, errorMessage } from "@/lib/client-api";
import type { Post } from "@/types";

/** Optimistic like / save / share state for one post, persisted through the API. */
export function usePostActions(post: Post) {
  const { requireAuth, toast } = useApp();
  const { t } = useI18n();
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likesCount);
  const [saved, setSaved] = useState(post.saved);
  const [saves, setSaves] = useState(post.savesCount);
  const [shares, setShares] = useState(post.sharesCount);
  const [comments, setComments] = useState(post.commentsCount);

  const toggleLike = (force?: boolean) =>
    requireAuth(async () => {
      const next = force ?? !liked;
      if (next === liked) return;
      setLiked(next);
      setLikes((n) => n + (next ? 1 : -1));
      try {
        const res = await api<{ likesCount: number }>(`/api/posts/${post._id}/like`, { method: next ? "POST" : "DELETE" });
        setLikes(res.likesCount);
      } catch (error) {
        setLiked(!next);
        setLikes((n) => n + (next ? -1 : 1));
        toast(errorMessage(error), "error");
      }
    });

  const toggleSave = () =>
    requireAuth(async () => {
      const next = !saved;
      setSaved(next);
      setSaves((n) => n + (next ? 1 : -1));
      try {
        const res = await api<{ savesCount: number }>(`/api/posts/${post._id}/save`, { method: next ? "POST" : "DELETE" });
        setSaves(res.savesCount);
        toast(next ? t("post.saved") : t("post.unsaved"), "info");
      } catch (error) {
        setSaved(!next);
        setSaves((n) => n + (next ? -1 : 1));
        toast(errorMessage(error), "error");
      }
    });

  const share = async () => {
    const url = `${window.location.origin}/posts/${post._id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: t("post.shareTitle", { username: post.author.username }), text: post.caption.slice(0, 100), url });
      } else {
        await navigator.clipboard.writeText(url);
        toast(t("post.copied"), "info");
      }
    } catch {
      return; // Share sheet dismissed.
    }
    api<{ sharesCount: number }>(`/api/posts/${post._id}/share`, { method: "POST" })
      .then((r) => setShares(r.sharesCount))
      .catch(() => undefined);
  };

  const recordView = () => {
    api(`/api/posts/${post._id}/view`, { method: "POST" }).catch(() => undefined);
  };

  return { liked, likes, saved, saves, shares, comments, setComments, toggleLike, toggleSave, share, recordView };
}
