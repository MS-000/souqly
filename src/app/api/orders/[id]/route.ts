import { route, assertObjectId, parseBody, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { orderStatusSchema } from "@/lib/validation";
import { getOrderForUser, transitionOrder } from "@/server/services/order.service";

type P = { id: string };

export const GET = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  const result = await getOrderForUser(id, me);
  if (!result) throw new ApiError(404, "errors.orderNotFound");
  return result;
});

/** Status changes are validated server-side against the order state machine. */
export const PATCH = route<P>(async (req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  const { status, note } = await parseBody(req, orderStatusSchema);
  return { order: await transitionOrder(id, me, status, note) };
});
