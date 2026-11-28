import { route, assertObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { setLike } from "@/server/services/post.service";

type P = { id: string };

export const POST = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  rateLimit(`like:${me.id}`, 120, 60 * 1000);
  return setLike(id, me.id, true);
});

export const DELETE = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  return setLike(id, me.id, false);
});
