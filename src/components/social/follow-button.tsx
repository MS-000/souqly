"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/providers/app-provider";
import { useI18n } from "@/i18n/client";
import { api, errorMessage } from "@/lib/client-api";
import { cn } from "@/lib/utils";

export function FollowButton({
  userId,
  initialFollowing,
  size = "md",
  className,
  onChange,
  refresh = false,
}: {
  userId: string;
  initialFollowing: boolean;
  size?: "sm" | "md";
  className?: string;
  onChange?: (following: boolean, followersCount: number) => void;
  /** Re-render server components after the change (profile/shop counters). */
  refresh?: boolean;
}) {
  const { user, requireAuth, toast } = useApp();
  const { t } = useI18n();
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);

  if (user?.id === userId) return null;

  const toggle = () =>
    requireAuth(async () => {
      const next = !following;
      setFollowing(next);
      setBusy(true);
      try {
        const res = await api<{ following: boolean; followersCount: number }>(`/api/users/${userId}/follow`, {
          method: next ? "POST" : "DELETE",
        });
        onChange?.(res.following, res.followersCount);
        if (refresh) router.refresh();
      } catch (error) {
        setFollowing(!next);
        toast(errorMessage(error), "error");
      } finally {
        setBusy(false);
      }
    });

  return (
    <Button
      size={size}
      variant={following ? "secondary" : "primary"}
      onClick={toggle}
      disabled={busy}
      className={cn("min-w-24", className)}
      aria-pressed={following}
    >
      {following ? t("follow.following") : t("follow.follow")}
    </Button>
  );
}
