import { route, assertObjectId, ApiError } from "@/lib/api";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { deletePost, getPost } from "@/server/services/post.service";

type P = { id: string };

export const GET = route<P>(async (_req, { id }) => {
  assertObjectId(id);
  const viewer = await getCurrentUser();
  const post = await getPost(id, viewer?.id);
  if (!post) throw new ApiError(404, "errors.postNotFound");
  return { post };
});

export const DELETE = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  await deletePost(id, me);
  return { ok: true };
});
