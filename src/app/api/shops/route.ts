import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { clampInt } from "@/lib/utils";
import { shopSchema } from "@/lib/validation";
import { createShop, listShops } from "@/server/services/catalog.service";

export const GET = route(async (req) => {
  const q = req.nextUrl.searchParams.get("q") ?? undefined;
  const page = clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200);
  return listShops({ q, page });
});

/** Creating a shop upgrades the account to the seller role. */
export const POST = route(async (req) => {
  const me = await requireUser();
  const input = await parseBody(req, shopSchema);
  return { shop: await createShop(me.id, input) };
});
