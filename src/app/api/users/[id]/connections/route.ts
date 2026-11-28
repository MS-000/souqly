import { route, assertObjectId } from "@/lib/api";
import { clampInt } from "@/lib/utils";
import { listFollowers, listFollowing } from "@/server/services/user.service";

export const GET = route<{ id: string }>(async (req, { id }) => {
  assertObjectId(id);
  const type = req.nextUrl.searchParams.get("type") === "following" ? "following" : "followers";
  const page = clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200);
  return type === "following" ? listFollowing(id, page) : listFollowers(id, page);
});
