"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Video, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { errorMessage, uploadFile } from "@/lib/client-api";
import { cn } from "@/lib/utils";

const IMAGE_TYPES = "image/jpeg,image/png,image/webp";
const VIDEO_TYPES = "video/mp4,video/webm,video/quicktime";

function useUploader(onError: (msg: string) => void) {
  const { tx } = useI18n();
  const [uploading, setUploading] = useState(0);
  const upload = async (files: File[]) => {
    setUploading((n) => n + files.length);
    const results: { url: string; kind: "image" | "video"; poster?: string }[] = [];
    for (const file of files) {
      try {
        results.push(await uploadFile(file));
      } catch (e) {
        onError(`${file.name}: ${tx(errorMessage(e))}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    return results;
  };
  return { uploading, upload };
}

/** Ordered list of uploaded images (first = cover). */
export function ImageListInput({ value, onChange, max = 8, error }: { value: string[]; onChange: (v: string[]) => void; max?: number; error?: string }) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { uploading, upload } = useUploader(setUploadError);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploadError(null);
    const room = max - value.length;
    const done = await upload([...files].slice(0, room));
    onChange([...value, ...done.map((d) => d.url)]);
  };

  const move = (i: number, dir: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((url, i) => (
          <div key={url} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-surface-2">
            <img src={url} alt="" className="h-full w-full object-cover" />
            {i === 0 ? <span className="absolute top-1.5 start-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold">{t("upload.cover")}</span> : null}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              <span className="flex gap-1">
                {i > 0 ? (
                  <button type="button" onClick={() => move(i, -1)} className="rounded-md bg-black/70 p-1" aria-label={t("upload.moveBefore")}>
                    <ArrowLeft className="size-3.5 rtl:-scale-x-100" />
                  </button>
                ) : null}
                {i < value.length - 1 ? (
                  <button type="button" onClick={() => move(i, 1)} className="rounded-md bg-black/70 p-1" aria-label={t("upload.moveAfter")}>
                    <ArrowRight className="size-3.5 rtl:-scale-x-100" />
                  </button>
                ) : null}
              </span>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded-md bg-black/70 p-1 hover:text-danger" aria-label={t("common.remove")}>
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`u${i}`} className="flex aspect-square items-center justify-center rounded-xl border border-line bg-surface-2">
            <Loader2 className="size-5 animate-spin text-muted" />
          </div>
        ))}
        {value.length + uploading < max ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(
              "flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed text-muted transition hover:border-accent hover:text-fg",
              error ? "border-danger" : "border-line-strong",
            )}
          >
            <ImagePlus className="size-6" />
            <span className="text-xs font-semibold">{t("upload.add")}</span>
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept={IMAGE_TYPES} multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      <p className="mt-2 text-xs text-subtle">{t("upload.hint", { count: value.length, max })}</p>
      {uploadError ? <p className="mt-1 text-xs text-danger">{uploadError}</p> : null}
    </div>
  );
}

/** One image or video (logo, cover, product video). */
export function SingleMediaInput({
  value,
  onChange,
  kind = "image",
  shape = "square",
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  kind?: "image" | "video";
  shape?: "square" | "wide" | "round";
  label: string;
}) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const { uploading, upload } = useUploader(setError);

  const pick = async (files: FileList | null) => {
    if (!files?.[0]) return;
    setError(null);
    const [done] = await upload([files[0]]);
    if (done) onChange(done.url);
  };

  const box = cn(
    "relative flex items-center justify-center overflow-hidden border border-line bg-surface-2",
    shape === "wide" ? "aspect-[3/1] w-full rounded-xl" : shape === "round" ? "size-24 rounded-full" : "size-24 rounded-xl",
  );

  return (
    <div>
      <div className={box}>
        {value ? (
          kind === "image" ? <img src={value} alt="" className="h-full w-full object-cover" /> : <video src={value} className="h-full w-full object-cover" muted playsInline controls />
        ) : uploading ? (
          <Loader2 className="size-5 animate-spin text-muted" />
        ) : kind === "image" ? (
          <ImagePlus className="size-6 text-subtle" />
        ) : (
          <Video className="size-6 text-subtle" />
        )}
      </div>
      <div className="mt-2 flex gap-3 text-xs font-semibold">
        <button type="button" onClick={() => input.current?.click()} className="text-accent hover:underline" disabled={uploading > 0}>
          {value ? t("upload.replace") : label}
        </button>
        {value ? (
          <button type="button" onClick={() => onChange("")} className="text-muted hover:text-danger">
            {t("common.remove")}
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept={kind === "image" ? IMAGE_TYPES : VIDEO_TYPES} hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}

export { useUploader, IMAGE_TYPES, VIDEO_TYPES };
