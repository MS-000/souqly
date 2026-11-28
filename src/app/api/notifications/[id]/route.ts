import { route, assertObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { markRead } from "@/server/services/notification.service";

export const PATCH = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  await markRead(me.id, id);
  return { ok: true };
});
