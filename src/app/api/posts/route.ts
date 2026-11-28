import { route, parseBody } from "@/lib/api";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { clampInt } from "@/lib/utils";
import { postSchema } from "@/lib/validation";
import { createPost, getFeed } from "@/server/services/post.service";

export const GET = route(async (req) => {
  const viewer = await getCurrentUser();
  const tab = req.nextUrl.searchParams.get("tab") === "following" ? "following" : "foryou";
  const page = clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200);
  return getFeed({ viewerId: viewer?.id, tab, page });
});

export const POST = route(async (req) => {
  const me = await requireUser();
  rateLimit(`post:${me.id}`, 20, 60 * 60 * 1000);
  const input = await parseBody(req, postSchema);
  return { id: await createPost(me.id, input) };
});
