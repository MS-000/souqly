import "server-only";
import { Types, type PipelineStage } from "mongoose";
import { Comment, Follow, Like, Post, Product, SavedPost, User } from "@/models";
import { ApiError } from "@/lib/api-error";
import { extractHashtags, toPlain } from "@/lib/utils";
import type { PostInput } from "@/lib/validation";
import type { Paginated, Post as PostDTO, SessionUser } from "@/types";
import { notify } from "./notification.service";
import { PRODUCT_CARD, SHOP_SUMMARY, USER_SUMMARY, pageArgs, paginate } from "./projections";

const POPULATE = [
  { path: "author", select: USER_SUMMARY },
  { path: "products", select: PRODUCT_CARD, populate: { path: "shop", select: SHOP_SUMMARY } },
];

type RawPost = Omit<PostDTO, "liked" | "saved" | "followingAuthor">;

/** Adds the viewer-specific flags (liked, saved, following author) in three batched queries. */
async function decorate(rows: unknown[], viewerId?: string): Promise<PostDTO[]> {
  const posts = toPlain<RawPost[]>(rows).filter((p) => p.author);
  if (posts.length === 0) return [];
  let liked = new Set<string>();
  let saved = new Set<string>();
  let following = new Set<string>();
  if (viewerId) {
    const ids = posts.map((p) => p._id);
    const authors = [...new Set(posts.map((p) => p.author._id))];
    const [likes, saves, follows] = await Promise.all([
      Like.find({ user: viewerId, post: { $in: ids } }).select("post").lean(),
      SavedPost.find({ user: viewerId, post: { $in: ids } }).select("post").lean(),
      Follow.find({ follower: viewerId, following: { $in: authors } }).select("following").lean(),
    ]);
    liked = new Set(likes.map((l) => String(l.post)));
    saved = new Set(saves.map((s) => String(s.post)));
    following = new Set(follows.map((f) => String(f.following)));
  }
  return posts.map((p) => ({
    ...p,
    products: (p.products ?? []).filter((prod) => prod && prod.status === "active" && prod.shop),
    liked: liked.has(p._id),
    saved: saved.has(p._id),
    followingAuthor: following.has(p.author._id),
  }));
}

export async function createPost(userId: string, input: PostInput) {
  if (input.products.length) {
    const count = await Product.countDocuments({ _id: { $in: input.products }, status: "active" });
    if (count !== new Set(input.products).size) throw new ApiError(400, "errors.taggedUnavailable");
  }
  const post = await Post.create({
    author: userId,
    type: input.media[0].kind,
    media: input.media,
    caption: input.caption,
    hashtags: extractHashtags(input.caption),
    products: [...new Set(input.products)],
  });
  await User.updateOne({ _id: userId }, { $inc: { postsCount: 1 } });
  return String(post._id);
}

export async function getFeed(opts: {
  viewerId?: string;
  tab: "foryou" | "following";
  page: number;
  limit?: number;
}): Promise<Paginated<PostDTO>> {
  const limit = opts.limit ?? 6;
  const { skip } = pageArgs(opts.page, limit);

  if (opts.tab === "following") {
    if (!opts.viewerId) return { items: [], page: opts.page, hasMore: false };
    const ids = await Follow.find({ follower: opts.viewerId }).distinct("following");
    const rows = await Post.find({ author: { $in: ids } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit + 1)
      .populate(POPULATE)
      .lean();
    const page = paginate(rows, opts.page, limit);
    return { ...page, items: await decorate(page.items, opts.viewerId) };
  }

  // "For you": engagement weighted, decayed by age, with a boost for accounts the viewer follows.
  const followIds = opts.viewerId ? await Follow.find({ follower: opts.viewerId }).distinct("following") : [];
  const now = new Date();
  const pipeline: PipelineStage[] = [
    {
      $addFields: {
        ageHours: { $divide: [{ $subtract: [now, "$createdAt"] }, 3_600_000] },
        engagement: {
          $add: [
            { $multiply: ["$likesCount", 3] },
            { $multiply: ["$commentsCount", 4] },
            { $multiply: ["$savesCount", 5] },
            { $multiply: ["$sharesCount", 6] },
            { $multiply: ["$viewsCount", 0.05] },
            10,
          ],
        },
      },
    },
    {
      $addFields: {
        score: {
          $add: [
            { $divide: ["$engagement", { $pow: [{ $add: ["$ageHours", 2] }, 1.1] }] },
            { $cond: [{ $in: ["$author", followIds] }, 0.25, 0] },
          ],
        },
      },
    },
    { $sort: { score: -1, _id: -1 } },
    { $skip: skip },
    { $limit: limit + 1 },
    { $project: { ageHours: 0, engagement: 0, score: 0 } },
  ];
  const rows = await Post.aggregate(pipeline);
  await Post.populate(rows, POPULATE);
  const page = paginate(rows, opts.page, limit);
  return { ...page, items: await decorate(page.items, opts.viewerId) };
}

export async function getPost(id: string, viewerId?: string) {
  if (!Types.ObjectId.isValid(id)) return null;
  const row = await Post.findById(id).populate(POPULATE).lean();
  if (!row) return null;
  const [post] = await decorate([row], viewerId);
  return post ?? null;
}

export async function deletePost(id: string, user: SessionUser) {
  const post = await Post.findById(id).select("author");
  if (!post) throw new ApiError(404, "errors.postNotFound");
  if (String(post.author) !== user.id && user.role !== "admin") throw new ApiError(403, "errors.forbidden");
  await Promise.all([
    post.deleteOne(),
    Like.deleteMany({ post: id }),
    SavedPost.deleteMany({ post: id }),
    Comment.deleteMany({ post: id }),
    User.updateOne({ _id: post.author, postsCount: { $gt: 0 } }, { $inc: { postsCount: -1 } }),
  ]);
}

export async function setLike(postId: string, userId: string, like: boolean) {
  const post = await Post.findById(postId).select("author");
  if (!post) throw new ApiError(404, "errors.postNotFound");
  let changed = false;
  if (like) {
    try {
      await Like.create({ user: userId, post: postId });
      changed = true;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  } else {
    changed = (await Like.deleteOne({ user: userId, post: postId })).deletedCount > 0;
  }
  if (changed) {
    await Post.updateOne(
      like ? { _id: postId } : { _id: postId, likesCount: { $gt: 0 } },
      { $inc: { likesCount: like ? 1 : -1 } },
    );
    if (like) {
      const actor = await User.findById(userId).select("displayName").lean();
      await notify({
        recipient: post.author,
        actor: userId,
        type: "like",
        key: "like",
        params: { actor: actor?.displayName ?? "" },
        link: `/posts/${postId}`,
        post: postId,
      });
    }
  }
  const updated = await Post.findById(postId).select("likesCount").lean();
  return { liked: like, likesCount: updated?.likesCount ?? 0 };
}

export async function setSaved(postId: string, userId: string, save: boolean) {
  if (!(await Post.exists({ _id: postId }))) throw new ApiError(404, "errors.postNotFound");
  let changed = false;
  if (save) {
    try {
      await SavedPost.create({ user: userId, post: postId });
      changed = true;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  } else {
    changed = (await SavedPost.deleteOne({ user: userId, post: postId })).deletedCount > 0;
  }
  if (changed) {
    await Post.updateOne(
      save ? { _id: postId } : { _id: postId, savesCount: { $gt: 0 } },
      { $inc: { savesCount: save ? 1 : -1 } },
    );
  }
  const updated = await Post.findById(postId).select("savesCount").lean();
  return { saved: save, savesCount: updated?.savesCount ?? 0 };
}

export async function incrementCounter(postId: string, field: "sharesCount" | "viewsCount") {
  const updated = await Post.findByIdAndUpdate(postId, { $inc: { [field]: 1 } }, { new: true })
    .select(field)
    .lean();
  if (!updated) throw new ApiError(404, "errors.postNotFound");
  return { [field]: (updated as Record<string, unknown>)[field] as number };
}

export async function listUserPosts(authorId: string, viewerId: string | undefined, page = 1, limit = 18, type?: "video") {
  const filter: Record<string, unknown> = { author: authorId };
  if (type) filter.type = type;
  const rows = await Post.find(filter)
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .populate(POPULATE)
    .lean();
  const p = paginate(rows, page, limit);
  return { ...p, items: await decorate(p.items, viewerId) };
}

async function listByEdges(
  model: typeof Like | typeof SavedPost,
  userId: string,
  viewerId: string | undefined,
  page: number,
  limit: number,
) {
  const edges = await (model as typeof Like)
    .find({ user: userId })
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .select("post")
    .lean();
  const ids = edges.map((e) => e.post);
  const rows = await Post.find({ _id: { $in: ids } }).populate(POPULATE).lean();
  const byId = new Map(rows.map((r) => [String(r._id), r]));
  const ordered = ids.map((id) => byId.get(String(id))).filter(Boolean);
  const p = paginate(ordered, page, limit);
  return { ...p, items: await decorate(p.items, viewerId) };
}

export const listLikedPosts = (userId: string, viewerId?: string, page = 1, limit = 18) =>
  listByEdges(Like, userId, viewerId, page, limit);

export const listSavedPosts = (userId: string, page = 1, limit = 18) =>
  listByEdges(SavedPost, userId, userId, page, limit);

export async function postsForProduct(productId: string, viewerId?: string, limit = 6) {
  const rows = await Post.find({ products: productId }).sort({ likesCount: -1 }).limit(limit).populate(POPULATE).lean();
  return decorate(rows, viewerId);
}

export async function searchPosts(q: string, viewerId: string | undefined, page = 1, limit = 18) {
  const term = q.trim().replace(/^#/, "").toLowerCase();
  const filter = q.trim().startsWith("#")
    ? { hashtags: term }
    : { $or: [{ hashtags: term }, { caption: { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }] };
  const rows = await Post.find(filter)
    .sort({ likesCount: -1, createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .populate(POPULATE)
    .lean();
  const p = paginate(rows, page, limit);
  return { ...p, items: await decorate(p.items, viewerId) };
}

export async function trendingHashtags(limit = 10) {
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 60);
  const rows = await Post.aggregate<{ _id: string; count: number }>([
    { $match: { createdAt: { $gte: since } } },
    { $unwind: "$hashtags" },
    { $group: { _id: "$hashtags", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: limit },
  ]);
  return rows.map((r) => ({ tag: r._id, count: r.count }));
}
