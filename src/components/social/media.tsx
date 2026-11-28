"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { Play, Volume2, VolumeX } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useI18n } from "@/i18n/client";
import { cn, videoPoster } from "@/lib/utils";
import type { Media } from "@/types";

/** Autoplays while `active`, respects the global mute preference, reports a view after 2 s of playback. */
export function VideoPlayer({
  src,
  poster,
  active,
  onViewed,
  className,
  showMuteButton = false,
}: {
  src: string;
  poster?: string;
  active: boolean;
  onViewed?: () => void;
  className?: string;
  showMuteButton?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const viewed = useRef(false);
  const { muted, setMuted } = useApp();
  const { t } = useI18n();
  const [paused, setPaused] = useState(true);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (active) {
      video.play().catch(() => setPaused(true));
    } else {
      video.pause();
    }
  }, [active]);

  useEffect(() => {
    if (ref.current) ref.current.muted = muted;
  }, [muted]);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  };

  return (
    <div className={cn("relative h-full w-full bg-black", className)}>
      <video
        ref={ref}
        src={src}
        poster={poster ?? videoPoster(src)}
        className="h-full w-full object-cover"
        loop
        playsInline
        muted={muted}
        preload={active ? "auto" : "metadata"}
        onClick={toggle}
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onLoadedData={() => setLoading(false)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration) setProgress(v.currentTime / v.duration);
          if (!viewed.current && v.currentTime > 2) {
            viewed.current = true;
            onViewed?.();
          }
        }}
      />
      {paused && !loading ? (
        <button onClick={toggle} className="absolute inset-0 flex items-center justify-center" aria-label={t("feed.playVideo")}>
          <span className="flex size-16 items-center justify-center rounded-full bg-black/45 backdrop-blur-sm">
            <Play className="ms-1 size-8 fill-white text-white" />
          </span>
        </button>
      ) : null}
      {loading && active ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="size-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
        </div>
      ) : null}
      {showMuteButton ? (
        <button
          onClick={() => setMuted(!muted)}
          className="absolute end-3 top-3 rounded-full bg-black/45 p-2 text-white backdrop-blur-sm"
          aria-label={muted ? t("feed.unmute") : t("feed.mute")}
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-white/15">
        <div className="h-full bg-white/80" style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}

export function ImageCarousel({ media, className, fit = "cover" }: { media: Media[]; className?: string; fit?: "cover" | "contain" }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  return (
    <div className={cn("relative h-full w-full bg-black", className)}>
      <div
        ref={track}
        className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => {
          const el = e.currentTarget;
          // scrollLeft is negative in end-to-left layouts.
          setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
        }}
      >
        {media.map((m, i) => (
          <img
            key={m.url + i}
            src={m.url}
            alt=""
            loading={i === 0 ? "eager" : "lazy"}
            className={cn("h-full w-full shrink-0 snap-center", fit === "cover" ? "object-cover" : "object-contain")}
          />
        ))}
      </div>
      {media.length > 1 ? (
        <>
          <div className="absolute end-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-xs font-semibold text-white tabular" dir="ltr">
            {index + 1}/{media.length}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {media.map((_, i) => (
              <span key={i} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-4 bg-white" : "w-1.5 bg-white/50")} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

/** Static thumbnail for grids: first image, or a video frame. */
export function MediaThumb({ media, className }: { media: Media; className?: string }) {
  if (media.kind === "image") {
    return <img src={media.url} alt="" loading="lazy" className={cn("h-full w-full object-cover", className)} />;
  }
  const poster = media.poster ?? videoPoster(media.url);
  return poster ? (
    <img src={poster} alt="" loading="lazy" className={cn("h-full w-full object-cover", className)} />
  ) : (
    <video src={`${media.url}#t=0.5`} preload="metadata" muted playsInline className={cn("h-full w-full object-cover", className)} />
  );
}
