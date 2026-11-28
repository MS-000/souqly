import "server-only";
import { Types } from "mongoose";
import { Order, Product, Review, Shop } from "@/models";
import { ApiError } from "@/lib/api-error";
import { toPlain } from "@/lib/utils";
import type { Paginated, Review as ReviewDTO, SessionUser } from "@/types";
import { notify } from "./notification.service";
import { USER_SUMMARY, pageArgs, paginate } from "./projections";

export async function listReviews(filter: { product?: string; shop?: string }, page = 1, limit = 10) {
  const rows = await Review.find(filter)
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .populate("user", USER_SUMMARY)
    .populate("product", "title slug images")
    .lean();
  return paginate(toPlain<(ReviewDTO & { product?: { title: string; slug: string; images: string[] } })[]>(rows), page, limit) as Paginated<
    ReviewDTO & { product?: { title: string; slug: string; images: string[] } }
  >;
}

/** A customer may review a product once, after an order containing it is completed. */
export async function reviewEligibility(userId: string, productId: string) {
  const [order, existing] = await Promise.all([
    Order.findOne({ customer: userId, status: "completed", "items.product": productId }).select("_id").lean(),
    Review.exists({ user: userId, product: productId }),
  ]);
  return { canReview: Boolean(order) && !existing, orderId: order ? String(order._id) : null, reviewed: Boolean(existing) };
}

async function recomputeRatings(productId: Types.ObjectId, shopId: Types.ObjectId) {
  const [p] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const [s] = await Review.aggregate([
    { $match: { shop: shopId } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Promise.all([
    Product.updateOne({ _id: productId }, { ratingAvg: Math.round((p?.avg ?? 0) * 10) / 10, ratingCount: p?.count ?? 0 }),
    Shop.updateOne({ _id: shopId }, { ratingAvg: Math.round((s?.avg ?? 0) * 10) / 10, ratingCount: s?.count ?? 0 }),
  ]);
}

export async function createReview(user: SessionUser, productId: string, rating: number, comment: string) {
  const product = await Product.findById(productId).select("shop seller title slug").lean();
  if (!product) throw new ApiError(404, "errors.productNotFound");
  const { canReview, orderId, reviewed } = await reviewEligibility(user.id, productId);
  if (reviewed) throw new ApiError(409, "errors.alreadyReviewed");
  if (!canReview) throw new ApiError(403, "errors.reviewAfterDelivery");
  const review = await Review.create({ product: productId, shop: product.shop, user: user.id, order: orderId, rating, comment }).catch((error) => {
    if ((error as { code?: number }).code === 11000) throw new ApiError(409, "errors.alreadyReviewed");
    throw error;
  });
  await recomputeRatings(product._id, product.shop);
  await notify({
    recipient: product.seller,
    actor: user.id,
    type: "review",
    key: "review",
    params: { actor: user.displayName, title: product.title, rating },
    link: `/products/${product.slug}#avis`,
  });
  const populated = await Review.findById(review._id).populate("user", USER_SUMMARY).lean();
  return toPlain<ReviewDTO>(populated);
}
