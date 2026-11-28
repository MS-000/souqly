import { route, assertObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { deleteComment } from "@/server/services/comment.service";

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  return deleteComment(id, me);
});
