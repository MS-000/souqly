import { route, assertObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { markConversationRead } from "@/server/services/message.service";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  await markConversationRead(id, me.id);
  return { ok: true };
});
