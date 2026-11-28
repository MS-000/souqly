import { route, assertObjectId, parseBody, isObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { messageSchema } from "@/lib/validation";
import { listMessages, sendMessage } from "@/server/services/message.service";

type P = { id: string };

export const GET = route<P>(async (req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  const before = req.nextUrl.searchParams.get("before");
  const after = req.nextUrl.searchParams.get("after");
  return listMessages(id, me.id, {
    before: isObjectId(before) ? before : undefined,
    after: isObjectId(after) ? after : undefined,
  });
});

export const POST = route<P>(async (req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  rateLimit(`message:${me.id}`, 40, 60 * 1000);
  const { body, productId } = await parseBody(req, messageSchema);
  return { message: await sendMessage(id, me.id, body, productId) };
});
