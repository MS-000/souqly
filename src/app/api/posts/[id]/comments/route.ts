import { route, assertObjectId, parseBody, isObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { clampInt } from "@/lib/utils";
import { commentSchema } from "@/lib/validation";
import { createComment, listComments } from "@/server/services/comment.service";

type P = { id: string };

export const GET = route<P>(async (req, { id }) => {
  assertObjectId(id);
  const parent = req.nextUrl.searchParams.get("parent");
  const page = clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200);
  return listComments(id, isObjectId(parent) ? parent : null, page);
});

export const POST = route<P>(async (req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  rateLimit(`comment:${me.id}`, 30, 60 * 1000);
  const { body, parentId } = await parseBody(req, commentSchema);
  return { comment: await createComment(id, me, body, parentId) };
});
