import "server-only";
import { Follow, Shop, User } from "@/models";
import { ApiError } from "@/lib/api-error";
import { toPlain } from "@/lib/utils";
import type { ProfileInput } from "@/lib/validation";
import type { Paginated, UserProfile, UserSummary } from "@/types";
import { notify } from "./notification.service";
import { USER_SUMMARY, pageArgs, paginate } from "./projections";

export async function getProfile(username: string, viewerId?: string): Promise<UserProfile | null> {
  const user = await User.findOne({ username: username.toLowerCase() })
    .select(`${USER_SUMMARY} bio followersCount followingCount postsCount createdAt`)
    .lean();
  if (!user) return null;
  const [isFollowing, shop] = await Promise.all([
    viewerId ? Follow.exists({ follower: viewerId, following: user._id }) : null,
    user.role === "seller" ? Shop.findOne({ owner: user._id }).select("slug name logo").lean() : null,
  ]);
  return {
    ...toPlain<Omit<UserProfile, "isFollowing" | "isSelf" | "shop">>(user),
    isFollowing: Boolean(isFollowing),
    isSelf: viewerId === String(user._id),
    shop: shop ? { slug: shop.slug, name: shop.name, logo: shop.logo ?? "" } : null,
  };
}

export async function getAccount(userId: string) {
  const user = await User.findById(userId).select(`${USER_SUMMARY} email bio phone wilaya`).lean();
  return user ? toPlain<UserSummary & { email: string; bio: string; phone: string; wilaya: string }>(user) : null;
}

export async function updateProfile(userId: string, input: ProfileInput) {
  const taken = await User.exists({ username: input.username, _id: { $ne: userId } });
  if (taken) throw new ApiError(409, "errors.usernameTaken", undefined, { username: "errors.usernameTaken" });
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        displayName: input.displayName,
        username: input.username,
        bio: input.bio,
        avatar: input.avatar ?? "",
        phone: input.phone ?? "",
        wilaya: input.wilaya ?? "",
      },
    },
    { new: true, runValidators: true },
  ).lean();
  return toPlain<UserSummary>(user);
}

export async function followUser(followerId: string, targetId: string) {
  if (followerId === targetId) throw new ApiError(400, "errors.followSelf");
  const target = await User.findById(targetId).select("_id displayName");
  if (!target) throw new ApiError(404, "errors.userNotFound");
  try {
    await Follow.create({ follower: followerId, following: targetId });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    const current = await User.findById(targetId).select("followersCount").lean();
    return { following: true, followersCount: current?.followersCount ?? 0 };
  }
  const [updated, follower] = await Promise.all([
    User.findByIdAndUpdate(targetId, { $inc: { followersCount: 1 } }, { new: true }).select("followersCount").lean(),
    User.findByIdAndUpdate(followerId, { $inc: { followingCount: 1 } }, { new: true }).select("username displayName").lean(),
  ]);
  await notify({
    recipient: targetId,
    actor: followerId,
    type: "follow",
    key: "follow",
    params: { actor: follower?.displayName ?? "" },
    link: `/u/${follower?.username}`,
  });
  return { following: true, followersCount: updated?.followersCount ?? 0 };
}

export async function unfollowUser(followerId: string, targetId: string) {
  const res = await Follow.deleteOne({ follower: followerId, following: targetId });
  if (res.deletedCount) {
    await Promise.all([
      User.updateOne({ _id: targetId, followersCount: { $gt: 0 } }, { $inc: { followersCount: -1 } }),
      User.updateOne({ _id: followerId, followingCount: { $gt: 0 } }, { $inc: { followingCount: -1 } }),
    ]);
  }
  const current = await User.findById(targetId).select("followersCount").lean();
  return { following: false, followersCount: current?.followersCount ?? 0 };
}

async function listFollowEdges(
  filter: Record<string, string>,
  field: "follower" | "following",
  page: number,
  limit: number,
): Promise<Paginated<UserSummary>> {
  const rows = await Follow.find(filter)
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(pageArgs(page, limit).limit)
    .populate(field, USER_SUMMARY)
    .lean();
  const users = rows.map((r) => r[field]).filter(Boolean);
  return paginate(toPlain<UserSummary[]>(users), page, limit);
}

export const listFollowers = (userId: string, page = 1, limit = 30) =>
  listFollowEdges({ following: userId }, "follower", page, limit);

export const listFollowing = (userId: string, page = 1, limit = 30) =>
  listFollowEdges({ follower: userId }, "following", page, limit);

export async function followedIds(viewerId: string | undefined, ids: string[]) {
  if (!viewerId || ids.length === 0) return new Set<string>();
  const rows = await Follow.find({ follower: viewerId, following: { $in: ids } }).select("following").lean();
  return new Set(rows.map((r) => String(r.following)));
}

export async function suggestedUsers(viewerId: string | undefined, limit = 6) {
  const exclude = viewerId ? [...(await Follow.find({ follower: viewerId }).distinct("following")), viewerId] : [];
  const users = await User.find({ _id: { $nin: exclude } })
    .sort({ followersCount: -1 })
    .limit(limit)
    .select(`${USER_SUMMARY} followersCount bio`)
    .lean();
  return toPlain<(UserSummary & { followersCount: number; bio: string })[]>(users);
}
