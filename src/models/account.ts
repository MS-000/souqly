import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

export const NOTIFICATION_TYPES = [
  "follow",
  "like",
  "comment",
  "reply",
  "order_new",
  "order_update",
  "review",
  "wallet",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    /** Translation key under `notif.*` and its parameters; rendered in the reader's language. */
    key: { type: String, default: "" },
    params: { type: Schema.Types.Mixed, default: {} },
    /** French rendering kept as a fallback for clients that don't know the key. */
    text: { type: String, required: true, maxlength: 300 },
    link: { type: String, default: "" },
    post: { type: Schema.Types.ObjectId, ref: "Post" },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, read: 1 });

const walletSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    /** Spendable balance (DZD). */
    balance: { type: Number, default: 0, min: 0 },
    /** Amount reserved by pending withdrawals. */
    held: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "DZD" },
  },
  { timestamps: true },
);

export const TRANSACTION_TYPES = ["topup", "withdrawal", "payment", "refund", "earning"] as const;
export const TRANSACTION_STATUSES = ["pending", "completed", "cancelled", "failed"] as const;

const transactionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    direction: { type: String, enum: ["credit", "debit"], required: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: TRANSACTION_STATUSES, default: "pending" },
    reference: { type: String, required: true, unique: true },
    method: { type: String, default: "" },
    account: { type: String, default: "" },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    note: { type: String, default: "" },
    /** Always "mock" until a real payment provider is integrated. */
    mode: { type: String, enum: ["mock", "live"], default: "mock" },
  },
  { timestamps: true },
);
transactionSchema.index({ user: 1, createdAt: -1 });

export type NotificationDoc = InferSchemaType<typeof notificationSchema>;
export type WalletDoc = InferSchemaType<typeof walletSchema>;
export type TransactionDoc = InferSchemaType<typeof transactionSchema>;

export const Notification =
  (models.Notification as Model<NotificationDoc>) || model<NotificationDoc>("Notification", notificationSchema);
export const Wallet = (models.Wallet as Model<WalletDoc>) || model<WalletDoc>("Wallet", walletSchema);
export const Transaction =
  (models.Transaction as Model<TransactionDoc>) || model<TransactionDoc>("Transaction", transactionSchema);
