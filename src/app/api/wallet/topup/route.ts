import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { topupSchema } from "@/lib/validation";
import { createTopup } from "@/server/services/wallet.service";

export const POST = route(async (req) => {
  const me = await requireUser();
  rateLimit(`topup:${me.id}`, 10, 60 * 60 * 1000);
  const { amount, method } = await parseBody(req, topupSchema);
  return { transaction: await createTopup(me.id, amount, method) };
});
