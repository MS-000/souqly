import { route } from "@/lib/api";
import { requireSeller } from "@/lib/auth/session";
import { getSellerStats } from "@/server/services/seller.service";

export const GET = route(async () => {
  const seller = await requireSeller();
  return { stats: await getSellerStats(seller.shop.id, seller.id) };
});
