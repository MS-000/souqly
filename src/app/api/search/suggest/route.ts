import { route, requestI18n } from "@/lib/api";
import { suggest } from "@/server/services/search.service";

export const GET = route(async (req) => {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 60);
  return { items: await suggest(q, requestI18n(req)) };
});
