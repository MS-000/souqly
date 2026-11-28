import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { searchProductsForTagging } from "@/server/services/catalog.service";

export const GET = route(async (req) => {
  await requireUser();
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  return { items: await searchProductsForTagging(q) };
});
