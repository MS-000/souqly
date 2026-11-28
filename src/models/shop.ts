import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const shopSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logo: { type: String, default: "" },
    cover: { type: String, default: "" },
    description: { type: String, default: "", maxlength: 500 },
    category: { type: Schema.Types.ObjectId, ref: "Category" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
    wilaya: { type: String, default: "" },
    address: { type: String, default: "" },
    deliveryFeeHome: { type: Number, default: 600, min: 0 },
    deliveryFeeDesk: { type: Number, default: 400, min: 0 },
    /** Order subtotal from which delivery is free (0 = never free). */
    freeDeliveryThreshold: { type: Number, default: 0, min: 0 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    productsCount: { type: Number, default: 0, min: 0 },
    salesCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

shopSchema.index({ name: "text", description: "text" });
shopSchema.index({ isActive: 1, salesCount: -1 });

export type ShopDoc = InferSchemaType<typeof shopSchema>;
export const Shop = (models.Shop as Model<ShopDoc>) || model<ShopDoc>("Shop", shopSchema);
