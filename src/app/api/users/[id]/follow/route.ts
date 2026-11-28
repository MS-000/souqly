import { route, assertObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { followUser, unfollowUser } from "@/server/services/user.service";

type P = { id: string };

export const POST = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  rateLimit(`follow:${me.id}`, 60, 60 * 1000);
  return followUser(me.id, id);
});

export const DELETE = route<P>(async (_req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  return unfollowUser(me.id, id);
});
