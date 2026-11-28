import { route, assertObjectId, ApiError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { clampInt } from "@/lib/utils";
import { listLikedPosts, listSavedPosts, listUserPosts } from "@/server/services/post.service";

export const GET = route<{ id: string }>(async (req, { id }) => {
  assertObjectId(id);
  const viewer = await getCurrentUser();
  const page = clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200);
  const tab = req.nextUrl.searchParams.get("tab");
  if (tab === "saved") {
    if (viewer?.id !== id) throw new ApiError(403, "errors.savedPrivate");
    return listSavedPosts(id, page);
  }
  if (tab === "liked") return listLikedPosts(id, viewer?.id, page);
  if (tab === "videos") return listUserPosts(id, viewer?.id, page, 18, "video");
  return listUserPosts(id, viewer?.id, page);
});
