import "server-only";
import { Comment, Post } from "@/models";
import { ApiError } from "@/lib/api-error";
import { toPlain } from "@/lib/utils";
import type { Comment as CommentDTO, Paginated, SessionUser } from "@/types";
import { notify } from "./notification.service";
import { USER_SUMMARY, pageArgs, paginate } from "./projections";

export async function listComments(
  postId: string,
  parentId: string | null,
  page = 1,
  limit = 20,
): Promise<Paginated<CommentDTO>> {
  const rows = await Comment.find({ post: postId, parent: parentId })
    .sort({ createdAt: parentId ? 1 : -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .populate("author", USER_SUMMARY)
    .lean();
  return paginate(toPlain<CommentDTO[]>(rows), page, limit);
}

export async function createComment(postId: string, user: SessionUser, body: string, parentId?: string | null) {
  const post = await Post.findById(postId).select("author");
  if (!post) throw new ApiError(404, "errors.postNotFound");

  let parent = null;
  if (parentId) {
    parent = await Comment.findById(parentId).select("post parent author");
    if (!parent || String(parent.post) !== postId) throw new ApiError(404, "errors.commentNotFound");
    // Replies stay one level deep: replying to a reply attaches to its top-level comment.
    if (parent.parent) parent = await Comment.findById(parent.parent).select("post parent author");
    if (!parent) throw new ApiError(404, "errors.commentNotFound");
  }

  const comment = await Comment.create({ post: postId, author: user.id, parent: parent?._id ?? null, body });
  await Post.updateOne({ _id: postId }, { $inc: { commentsCount: 1 } });
  if (parent) await Comment.updateOne({ _id: parent._id }, { $inc: { repliesCount: 1 } });

  const excerpt = body.length > 60 ? `${body.slice(0, 60)}…` : body;
  if (parent) {
    await notify({
      recipient: parent.author,
      actor: user.id,
      type: "reply",
      key: "reply",
      params: { actor: user.displayName, excerpt },
      link: `/posts/${postId}`,
      post: postId,
    });
  }
  if (!parent || String(parent.author) !== String(post.author)) {
    await notify({
      recipient: post.author,
      actor: user.id,
      type: "comment",
      key: "comment",
      params: { actor: user.displayName, excerpt },
      link: `/posts/${postId}`,
      post: postId,
    });
  }

  const populated = await Comment.findById(comment._id).populate("author", USER_SUMMARY).lean();
  return toPlain<CommentDTO>(populated);
}

export async function deleteComment(commentId: string, user: SessionUser) {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, "errors.commentNotFound");
  const post = await Post.findById(comment.post).select("author");
  const allowed = String(comment.author) === user.id || String(post?.author) === user.id || user.role === "admin";
  if (!allowed) throw new ApiError(403, "errors.forbidden");

  const removedReplies = comment.parent ? 0 : (await Comment.deleteMany({ parent: comment._id })).deletedCount;
  await comment.deleteOne();
  const removed = 1 + removedReplies;
  await Post.updateOne({ _id: comment.post }, [
    { $set: { commentsCount: { $max: [0, { $subtract: ["$commentsCount", removed] }] } } },
  ]);
  if (comment.parent) {
    await Comment.updateOne({ _id: comment.parent, repliesCount: { $gt: 0 } }, { $inc: { repliesCount: -1 } });
  }
  return { removed };
}
