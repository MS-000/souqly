import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";
import { ORDER_STATUSES } from "@/lib/order-status";

const cartItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variant: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1, max: 99 },
  },
  { _id: true },
);

const cartSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true },
);

/** Line items are a snapshot: the order must not change if the product is later edited or deleted. */
const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    title: { type: String, required: true },
    image: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    variant: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const historySchema = new Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    by: { type: Schema.Types.ObjectId, ref: "User" },
    note: { type: String, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shop: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    items: {
      type: [orderItemSchema],
      validate: { validator: (v: unknown[]) => v.length > 0, message: "Commande vide" },
    },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    commission: { type: Number, default: 0, min: 0 },
    paymentMethod: { type: String, enum: ["cod", "wallet"], required: true },
    shipping: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      wilaya: { type: String, required: true },
      commune: { type: String, required: true },
      address: { type: String, default: "" },
      deliveryType: { type: String, enum: ["home", "desk"], required: true },
      note: { type: String, default: "" },
    },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);
orderSchema.index({ shop: 1, status: 1, createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });

const reviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    shop: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true },
);
reviewSchema.index({ user: 1, product: 1 }, { unique: true });

export type CartDoc = InferSchemaType<typeof cartSchema>;
export type OrderDoc = InferSchemaType<typeof orderSchema>;
export type ReviewDoc = InferSchemaType<typeof reviewSchema>;

export const Cart = (models.Cart as Model<CartDoc>) || model<CartDoc>("Cart", cartSchema);
export const Order = (models.Order as Model<OrderDoc>) || model<OrderDoc>("Order", orderSchema);
export const Review = (models.Review as Model<ReviewDoc>) || model<ReviewDoc>("Review", reviewSchema);
