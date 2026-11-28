import { route, assertObjectId } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { incrementCounter } from "@/server/services/post.service";

export const POST = route<{ id: string }>(async (req, { id }) => {
  assertObjectId(id);
  // One counted view per client per post every 10 minutes.
  rateLimit(`view:${clientIp(req.headers)}:${id}`, 1, 10 * 60 * 1000);
  return incrementCounter(id, "viewsCount");
});
