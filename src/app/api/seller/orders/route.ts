import { route } from "@/lib/api";
import { requireSeller } from "@/lib/auth/session";
import { ORDER_STATUSES } from "@/lib/order-status";
import { clampInt } from "@/lib/utils";
import { listShopOrders } from "@/server/services/order.service";

export const GET = route(async (req) => {
  const seller = await requireSeller();
  const status = req.nextUrl.searchParams.get("status") ?? "";
  const page = clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200);
  return listShopOrders(seller.shop.id, (ORDER_STATUSES as readonly string[]).includes(status) ? status : undefined, page);
});
