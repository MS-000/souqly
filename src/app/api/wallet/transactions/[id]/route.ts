import { z } from "zod";
import { route, assertObjectId, parseBody, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { cancelTransaction, confirmMockTopup } from "@/server/services/wallet.service";

const schema = z.object({ action: z.enum(["confirm_mock", "cancel"]) });

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  const { action } = await parseBody(req, schema);
  if (action === "confirm_mock") {
    // The mock confirmation stands in for a payment provider callback; off in production unless ALLOW_DEMO_WALLET=true.
    if (!env.demoWallet) throw new ApiError(403, "errors.mockDisabled");
    return { transaction: await confirmMockTopup(me.id, id) };
  }
  return { transaction: await cancelTransaction(me.id, id) };
});
