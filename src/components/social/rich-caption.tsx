"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Renders a caption with clickable #hashtags and a "voir plus" toggle. */
export function RichCaption({ text, clamp = true, className }: { text: string; clamp?: boolean; className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(!clamp);
  if (!text) return null;
  const parts = text.split(/(#[\p{L}\p{N}_]+)/gu);
  const long = text.length > 90;
  return (
    <div className={className}>
      <p dir="auto" className={cn("break-words whitespace-pre-line", !open && "line-clamp-2")}>
        {parts.map((part, i) =>
          part.startsWith("#") ? (
            <Link key={i} href={`/search?q=${encodeURIComponent(part)}&type=posts`} className="font-bold hover:underline">
              {part}
            </Link>
          ) : (
            <span key={i}>{part}</span>
          ),
        )}
      </p>
      {clamp && long ? (
        <button onClick={() => setOpen((o) => !o)} className="mt-0.5 text-[13px] font-bold opacity-80 hover:opacity-100">
          {open ? t("post.seeLess") : t("post.seeMore")}
        </button>
      ) : null}
    </div>
  );
}
