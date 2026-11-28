import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { withdrawSchema } from "@/lib/validation";
import { requestWithdrawal } from "@/server/services/wallet.service";

export const POST = route(async (req) => {
  const me = await requireUser();
  rateLimit(`withdraw:${me.id}`, 5, 60 * 60 * 1000);
  const input = await parseBody(req, withdrawSchema);
  return { transaction: await requestWithdrawal(me.id, input) };
});
