import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { clampInt } from "@/lib/utils";
import { checkoutSchema } from "@/lib/validation";
import { checkout, listCustomerOrders } from "@/server/services/order.service";

export const GET = route(async (req) => {
  const me = await requireUser();
  return listCustomerOrders(me.id, clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200));
});

export const POST = route(async (req) => {
  const me = await requireUser();
  rateLimit(`checkout:${me.id}`, 10, 10 * 60 * 1000);
  const input = await parseBody(req, checkoutSchema);
  return { orders: await checkout(me, input) };
});
