import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

/** One-to-one conversation. `key` is the two participant ids sorted and joined, so a pair has a single thread. */
const conversationSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    participants: {
      type: [{ type: Schema.Types.ObjectId, ref: "User" }],
      validate: { validator: (v: unknown[]) => v.length === 2, message: "Deux participants" },
    },
    lastMessage: {
      body: { type: String, default: "" },
      sender: { type: Schema.Types.ObjectId, ref: "User" },
    },
    lastMessageAt: { type: Date, default: null },
  },
  { timestamps: true },
);
conversationSchema.index({ participants: 1, lastMessageAt: -1 });

const messageSchema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, default: "", trim: true, maxlength: 1000 },
    /** Optional product shared in the message (e.g. a question about an item). */
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);
messageSchema.index({ conversation: 1, _id: -1 });
messageSchema.index({ conversation: 1, readAt: 1, sender: 1 });

export type ConversationDoc = InferSchemaType<typeof conversationSchema>;
export type MessageDoc = InferSchemaType<typeof messageSchema>;

export const Conversation =
  (models.Conversation as Model<ConversationDoc>) || model<ConversationDoc>("Conversation", conversationSchema);
export const Message = (models.Message as Model<MessageDoc>) || model<MessageDoc>("Message", messageSchema);
