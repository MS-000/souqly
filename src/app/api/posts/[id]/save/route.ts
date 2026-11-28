import { route, assertObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { setSaved } from "@/server/services/post.service";

type P = { id: string };

export const POST = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  return setSaved(id, me.id, true);
});

export const DELETE = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  return setSaved(id, me.id, false);
});
