"use client";
/* eslint-disable @next/next/no-img-element */

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Search, Tag, Video, X } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { IMAGE_TYPES, VIDEO_TYPES, useUploader } from "@/components/ui/media-input";
import { ImageCarousel, VideoPlayer } from "@/components/social/media";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { postSchema } from "@/lib/validation";
import type { Media, ProductCard } from "@/types";

export function CreatePostForm({ isSeller }: { isSeller: boolean }) {
  const router = useRouter();
  const { toast } = useApp();
  const { t, tx, f } = useI18n();
  const [media, setMedia] = useState<Media[]>([]);
  const [caption, setCaption] = useState("");
  const [tagged, setTagged] = useState<ProductCard[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const { uploading, upload } = useUploader((msg) => setError(msg));

  useEffect(() => {
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      api<{ items: ProductCard[] }>(`/api/products/tagging?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
        .then((r) => setResults(r.items))
        .catch(() => undefined);
    }, 200);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  const addImages = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const done = await upload([...files].slice(0, 10 - media.length));
    setMedia((m) => [...m.filter((x) => x.kind === "image"), ...done.map((d) => ({ url: d.url, kind: "image" as const }))]);
  };

  const addVideo = async (files: FileList | null) => {
    if (!files?.[0]) return;
    setError(null);
    const [done] = await upload([files[0]]);
    if (done) setMedia([{ url: done.url, kind: "video", poster: done.poster }]);
  };

  const submit = async () => {
    const payload = { caption, media, products: tagged.map((p) => p._id) };
    const parsed = postSchema.safeParse(payload);
    if (!parsed.success) {
      setError(tx(parsed.error.issues[0]?.message ?? "create.invalid"));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/posts", { method: "POST", body: parsed.data });
      toast(t("create.published"));
      router.push(`/posts/${id}`);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setSubmitting(false);
    }
  };

  const isVideo = media[0]?.kind === "video";

  return (
    <div className="grid gap-6 md:grid-cols-[300px_minmax(0,1fr)]">
      <div>
        <div className="relative mx-auto aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-2xl border border-line bg-surface">
          {media.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              {uploading ? <Loader2 className="size-8 animate-spin text-muted" /> : <ImagePlus className="size-10 text-subtle" />}
              <p className="text-sm font-semibold">{uploading ? t("create.uploading") : t("create.mediaEmpty")}</p>
              <p className="text-xs text-muted">{t("create.formatHint")}</p>
            </div>
          ) : isVideo ? (
            <VideoPlayer src={media[0].url} poster={media[0].poster} active showMuteButton />
          ) : (
            <ImageCarousel media={media} />
          )}
          {media.length ? (
            <button onClick={() => setMedia([])} className="absolute start-3 top-3 rounded-full bg-black/60 p-1.5" aria-label={t("create.removeMedia")}>
              <X className="size-4" />
            </button>
          ) : null}
        </div>
        <div className="mx-auto mt-3 grid max-w-[300px] grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => imageInput.current?.click()} disabled={uploading > 0 || isVideo || media.length >= 10}>
            <ImagePlus className="size-4" /> {t("create.photos")}
          </Button>
          <Button variant="secondary" onClick={() => videoInput.current?.click()} disabled={uploading > 0}>
            <Video className="size-4" /> {t("create.video")}
          </Button>
        </div>
        <input ref={imageInput} type="file" accept={IMAGE_TYPES} multiple hidden onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
        <input ref={videoInput} type="file" accept={VIDEO_TYPES} hidden onChange={(e) => { addVideo(e.target.files); e.target.value = ""; }} />
      </div>

      <div className="space-y-6">
        <Field label={t("create.caption")} hint={t("create.captionHint", { count: caption.length })} htmlFor="caption">
          <Textarea id="caption" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={2200} className="min-h-32" dir="auto" placeholder={t("create.captionPlaceholder")} />
        </Field>

        <div>
          <p className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold">
            <Tag className="size-4 text-accent" /> {t("create.tagProducts")} <span className="font-normal text-subtle">({tagged.length}/5)</span>
          </p>
          <p className="mb-3 text-xs text-muted">{isSeller ? t("create.tagHintSeller") : t("create.tagHintUser")}</p>
          {tagged.length ? (
            <div className="mb-3 flex flex-wrap gap-2">
              {tagged.map((p) => (
                <span key={p._id} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 py-1 pe-2 ps-1 text-xs font-semibold">
                  <img src={p.images[0]} alt="" className="size-6 rounded-full object-cover" />
                  <span className="max-w-40 truncate">{p.title}</span>
                  <button onClick={() => setTagged((t) => t.filter((x) => x._id !== p._id))} aria-label={t("common.remove")}>
                    <X className="size-3.5 text-muted hover:text-fg" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("create.searchProduct")} className="ps-10" />
          </div>
          <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-line">
            {results.length === 0 ? (
              <p className="p-4 text-center text-sm text-muted">{t("create.noProduct")}</p>
            ) : (
              results.map((p) => {
                const selected = tagged.some((t) => t._id === p._id);
                return (
                  <button
                    key={p._id}
                    type="button"
                    disabled={!selected && tagged.length >= 5}
                    onClick={() => setTagged((t) => (selected ? t.filter((x) => x._id !== p._id) : [...t, p]))}
                    className={cn("flex w-full items-center gap-3 border-b border-line px-3 py-2 text-start last:border-0 hover:bg-surface-2 disabled:opacity-40", selected && "bg-accent/8")}
                  >
                    <img src={p.images[0]} alt="" className="size-10 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{p.title}</span>
                      <span className="block text-xs text-muted">
                        {p.shop.name} · {f.dzd(p.price)}
                      </span>
                    </span>
                    <span className={cn("rounded-md px-2 py-1 text-xs font-bold", selected ? "bg-accent text-accent-ink" : "bg-surface-3 text-muted")}>{selected ? t("create.added") : t("common.add")}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <FormAlert>{error}</FormAlert>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => router.back()}>
            {t("common.cancel")}
          </Button>
          <Button size="lg" onClick={submit} loading={submitting} disabled={uploading > 0 || media.length === 0}>
            {t("create.publish")}
          </Button>
        </div>
      </div>
    </div>
  );
}
