import { route, assertObjectId, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { clampInt } from "@/lib/utils";
import { reviewSchema } from "@/lib/validation";
import { createReview, listReviews } from "@/server/services/review.service";

type P = { id: string };

export const GET = route<P>(async (req, { id }) => {
  assertObjectId(id);
  return listReviews({ product: id }, clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200));
});

export const POST = route<P>(async (req, { id }) => {
  const me = await requireUser();
  assertObjectId(id);
  rateLimit(`review:${me.id}`, 10, 60 * 60 * 1000);
  const { rating, comment } = await parseBody(req, reviewSchema);
  return { review: await createReview(me, id, rating, comment) };
});
