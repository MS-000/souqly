import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { clampInt } from "@/lib/utils";
import { listProducts, listShops } from "@/server/services/catalog.service";
import { searchPosts } from "@/server/services/post.service";
import { searchUsers } from "@/server/services/search.service";

export const GET = route(async (req) => {
  const params = req.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim().slice(0, 100);
  const page = clampInt(params.get("page"), 1, 1, 200);
  if (!q) return { items: [], page, hasMore: false };
  switch (params.get("type")) {
    case "shops":
      return listShops({ q, page });
    case "users":
      return searchUsers(q, page);
    case "posts":
      return searchPosts(q, (await getCurrentUser())?.id, page);
    default:
      return listProducts({ q, page, limit: 24, sort: "popular" });
  }
});
