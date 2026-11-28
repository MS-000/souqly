import { route, assertObjectId } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { incrementCounter } from "@/server/services/post.service";

export const POST = route<{ id: string }>(async (req, { id }) => {
  assertObjectId(id);
  rateLimit(`share:${clientIp(req.headers)}:${id}`, 5, 60 * 1000);
  return incrementCounter(id, "sharesCount");
});
