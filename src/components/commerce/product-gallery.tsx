"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { Play } from "lucide-react";
import { VideoPlayer } from "@/components/social/media";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, video, title }: { images: string[]; video?: string; title: string }) {
  const media = [...images.map((url) => ({ url, kind: "image" as const })), ...(video ? [{ url: video, kind: "video" as const }] : [])];
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const current = media[index];

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {media.length > 1 ? (
        <div className="no-scrollbar flex gap-2 overflow-x-auto md:max-h-[560px] md:flex-col md:overflow-y-auto">
          {media.map((m, i) => (
            <button
              key={m.url}
              onClick={() => setIndex(i)}
              className={cn("relative size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-surface-2 md:size-[72px]", i === index ? "border-fg" : "border-transparent opacity-70 hover:opacity-100")}
              aria-label={m.kind === "video" ? t("product.viewVideo") : t("product.image", { n: i + 1 })}
            >
              {m.kind === "image" ? (
                <img src={m.url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-surface-3">
                  <Play className="size-5 fill-fg" />
                </span>
              )}
            </button>
          ))}
        </div>
      ) : null}
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-surface-2 md:aspect-[4/5]">
        {current.kind === "image" ? (
          <img src={current.url} alt={title} className="h-full w-full object-cover" />
        ) : (
          <VideoPlayer src={current.url} active showMuteButton />
        )}
      </div>
    </div>
  );
}
