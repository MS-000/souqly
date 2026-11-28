import { route, parseBody } from "@/lib/api";
import { requireSeller } from "@/lib/auth/session";
import { shopSchema } from "@/lib/validation";
import { getShopById, updateShop } from "@/server/services/catalog.service";

export const GET = route(async () => {
  const seller = await requireSeller();
  return { shop: await getShopById(seller.shop.id) };
});

export const PATCH = route(async (req) => {
  const seller = await requireSeller();
  const input = await parseBody(req, shopSchema);
  return { shop: await updateShop(seller.shop.id, input) };
});
