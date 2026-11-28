import Link from "next/link";
import { Plus } from "lucide-react";
import { PostGrid } from "@/components/social/post-grid";
import { buttonClass } from "@/components/ui/button";
import { requirePageSeller } from "@/lib/auth/session";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";
import { listUserPosts } from "@/server/services/post.service";

export const generateMetadata = titled("meta.content");

export default async function SellerContentPage() {
  const seller = await requirePageSeller("/dashboard/content");
  const [posts, { t, f }] = await Promise.all([listUserPosts(seller.id, seller.id, 1, 24), getI18n()]);
  const totals = posts.items.reduce(
    (acc, p) => ({ views: acc.views + p.viewsCount, likes: acc.likes + p.likesCount, tagged: acc.tagged + (p.products.length ? 1 : 0) }),
    { views: 0, likes: 0, tagged: 0 },
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {t("dashboard.contentSummary", { views: f.count(totals.views), likes: f.count(totals.likes), tagged: totals.tagged, total: posts.items.length })}
        </p>
        <Link href="/create" className={buttonClass()}>
          <Plus className="size-4" /> {t("dashboard.contentCreate")}
        </Link>
      </div>
      <PostGrid
        initial={posts}
        endpoint={`/api/users/${seller.id}/posts`}
        emptyTitle={t("shop.noPosts")}
        emptyDescription={t("dashboard.contentEmptyDesc")}
      />
    </div>
  );
}
