import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const mediaSchema = new Schema(
  {
    url: { type: String, required: true },
    kind: { type: String, enum: ["image", "video"], required: true },
    poster: { type: String },
  },
  { _id: false },
);

const postSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["image", "video"], required: true },
    media: {
      type: [mediaSchema],
      validate: { validator: (v: unknown[]) => v.length >= 1 && v.length <= 10, message: "1 à 10 médias" },
    },
    caption: { type: String, default: "", maxlength: 2200 },
    hashtags: { type: [String], default: [], index: true },
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    savesCount: { type: Number, default: 0, min: 0 },
    sharesCount: { type: Number, default: 0, min: 0 },
    viewsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });
postSchema.index({ products: 1 });
postSchema.index({ caption: "text" }, { default_language: "none" });

export type PostDoc = InferSchemaType<typeof postSchema>;
export const Post = (models.Post as Model<PostDoc>) || model<PostDoc>("Post", postSchema);
