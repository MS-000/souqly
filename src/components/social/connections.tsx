"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client-api";
import { useI18n } from "@/i18n/client";
import type { Paginated, UserSummary } from "@/types";
import { UserRow } from "./user-row";

/** Follower / following counter that opens the list in a modal. */
export function ConnectionsLink({ userId, type, count }: { userId: string; type: "followers" | "following"; count: number }) {
  const { t, f } = useI18n();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<UserSummary[] | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async (p: number) => {
    setLoading(true);
    try {
      const res = await api<Paginated<UserSummary>>(`/api/users/${userId}/connections?type=${type}&page=${p}`);
      setItems((prev) => (p === 1 ? res.items : [...(prev ?? []), ...res.items]));
      setPage(p);
      setHasMore(res.hasMore);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && items === null) load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const label = type === "followers" ? t("profile.followers") : t("profile.followingCount");
  return (
    <>
      <button onClick={() => setOpen(true)} className="hover:underline">
        <strong className="tabular">{f.count(count)}</strong> <span className="text-muted">{label}</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={type === "followers" ? t("profile.followersTitle") : t("profile.followingTitle")}>
        <div className="space-y-4 p-5">
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          {items === null ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)
          ) : items.length === 0 ? (
            <EmptyState title={type === "followers" ? t("profile.noFollowers") : t("profile.noFollowing")} className="py-6" />
          ) : (
            items.map((u) => <UserRow key={u._id} user={u} showFollow={false} />)
          )}
          {hasMore ? (
            <Button variant="ghost" className="w-full" onClick={() => load(page + 1)} loading={loading}>
              {t("common.seeMore")}
            </Button>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
