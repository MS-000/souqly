import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const commentSchema = new Schema(
  {
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    parent: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
    body: { type: String, required: true, trim: true, maxlength: 500 },
    repliesCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);
commentSchema.index({ post: 1, parent: 1, createdAt: -1 });

const likeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
  },
  { timestamps: true },
);
likeSchema.index({ user: 1, post: 1 }, { unique: true });
likeSchema.index({ user: 1, createdAt: -1 });

const followSchema = new Schema(
  {
    follower: { type: Schema.Types.ObjectId, ref: "User", required: true },
    following: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  },
  { timestamps: true },
);
followSchema.index({ follower: 1, following: 1 }, { unique: true });

const savedPostSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true, index: true },
  },
  { timestamps: true },
);
savedPostSchema.index({ user: 1, post: 1 }, { unique: true });
savedPostSchema.index({ user: 1, createdAt: -1 });

export type CommentDoc = InferSchemaType<typeof commentSchema>;
export type LikeDoc = InferSchemaType<typeof likeSchema>;
export type FollowDoc = InferSchemaType<typeof followSchema>;
export type SavedPostDoc = InferSchemaType<typeof savedPostSchema>;

export const Comment = (models.Comment as Model<CommentDoc>) || model<CommentDoc>("Comment", commentSchema);
export const Like = (models.Like as Model<LikeDoc>) || model<LikeDoc>("Like", likeSchema);
export const Follow = (models.Follow as Model<FollowDoc>) || model<FollowDoc>("Follow", followSchema);
export const SavedPost =
  (models.SavedPost as Model<SavedPostDoc>) || model<SavedPostDoc>("SavedPost", savedPostSchema);
