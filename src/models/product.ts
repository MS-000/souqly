import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

export const PRODUCT_STATUSES = ["active", "draft", "archived"] as const;

const variantSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 30 },
    options: {
      type: [String],
      validate: { validator: (v: string[]) => v.length > 0 && v.length <= 20, message: "1 à 20 options" },
    },
  },
  { _id: false },
);

const productSchema = new Schema(
  {
    shop: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    seller: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "", maxlength: 4000 },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    images: {
      type: [String],
      validate: { validator: (v: string[]) => v.length >= 1 && v.length <= 8, message: "1 à 8 images" },
    },
    video: { type: String, default: "" },
    category: { type: Schema.Types.ObjectId, ref: "Category", index: true },
    variants: { type: [variantSchema], default: [] },
    stock: { type: Number, required: true, min: 0, default: 0 },
    status: { type: String, enum: PRODUCT_STATUSES, default: "active", index: true },
    tags: { type: [String], default: [] },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    salesCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

productSchema.index(
  { title: "text", description: "text", tags: "text" },
  { weights: { title: 10, tags: 5, description: 1 }, default_language: "french" },
);
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, salesCount: -1 });
productSchema.index({ shop: 1, status: 1, createdAt: -1 });

export type ProductDoc = InferSchemaType<typeof productSchema>;
export const Product = (models.Product as Model<ProductDoc>) || model<ProductDoc>("Product", productSchema);
