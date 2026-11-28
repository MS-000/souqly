"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { useI18n } from "@/i18n/client";
import type { UserSummary } from "@/types";
import { FollowButton } from "./follow-button";

export function UserRow({
  user,
  following = false,
  followersCount,
  subtitle,
  showFollow = true,
}: {
  user: UserSummary;
  following?: boolean;
  followersCount?: number;
  subtitle?: string;
  showFollow?: boolean;
}) {
  const { t, f } = useI18n();
  return (
    <div className="flex items-center gap-3">
      <Link href={`/u/${user.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar src={user.avatar} name={user.displayName} size={40} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 truncate text-sm font-bold">
            {user.displayName}
            {user.role === "seller" ? <span className="rounded bg-accent/15 px-1 text-[10px] font-bold text-accent">{t("profile.sellerBadge")}</span> : null}
          </span>
          <span className="block truncate text-xs text-muted">
            {subtitle ?? (followersCount !== undefined ? t("profile.followersLine", { username: user.username, count: f.count(followersCount) }) : `@${user.username}`)}
          </span>
        </span>
      </Link>
      {showFollow ? <FollowButton userId={user._id} initialFollowing={following} size="sm" className="min-w-20" /> : null}
    </div>
  );
}
