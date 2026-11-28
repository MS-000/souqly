import "server-only";
import { Types } from "mongoose";
import { Conversation, Message, Product, User } from "@/models";
import { ApiError } from "@/lib/api-error";
import { toPlain } from "@/lib/utils";
import type { ChatMessage, ConversationSummary, UserSummary } from "@/types";
import { USER_SUMMARY } from "./projections";

const PRODUCT_SHARE = "title slug price images";
const pairKey = (a: string, b: string) => [a, b].sort().join(":");

async function requireMembership(conversationId: string, userId: string) {
  const conversation = await Conversation.findOne({ _id: conversationId, participants: userId }).lean();
  if (!conversation) throw new ApiError(404, "errors.conversationNotFound");
  return conversation;
}

/** Returns the existing thread between two users, or creates it. */
export async function startConversation(meId: string, otherId: string) {
  if (meId === otherId) throw new ApiError(400, "errors.messageSelf");
  if (!(await User.exists({ _id: otherId }))) throw new ApiError(404, "errors.userNotFound");
  const key = pairKey(meId, otherId);
  const participants = [meId, otherId].sort().map((id) => new Types.ObjectId(id));
  try {
    const conversation = await Conversation.findOneAndUpdate(
      { key },
      { $setOnInsert: { key, participants } },
      { upsert: true, new: true },
    ).lean();
    return String(conversation!._id);
  } catch (error) {
    // Two simultaneous upserts: the loser hits the unique index and reads the winner's document.
    if ((error as { code?: number }).code !== 11000) throw error;
    const existing = await Conversation.findOne({ key }).select("_id").lean();
    return String(existing!._id);
  }
}

export async function listConversations(meId: string): Promise<ConversationSummary[]> {
  const rows = await Conversation.find({ participants: meId, lastMessageAt: { $ne: null } })
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .populate("participants", USER_SUMMARY)
    .lean();
  const ids = rows.map((r) => r._id);
  const unread = await Message.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { conversation: { $in: ids }, readAt: null, sender: { $ne: new Types.ObjectId(meId) } } },
    { $group: { _id: "$conversation", n: { $sum: 1 } } },
  ]);
  const unreadBy = new Map(unread.map((u) => [String(u._id), u.n]));
  return rows
    .map((r) => {
      const participants = toPlain<UserSummary[]>(r.participants).filter(Boolean);
      const other = participants.find((p) => p._id !== meId);
      if (!other) return null;
      return {
        _id: String(r._id),
        other,
        lastMessage: r.lastMessage?.sender ? { body: r.lastMessage.body ?? "", sender: String(r.lastMessage.sender) } : null,
        lastMessageAt: r.lastMessageAt ? new Date(r.lastMessageAt).toISOString() : null,
        unread: unreadBy.get(String(r._id)) ?? 0,
      };
    })
    .filter((c): c is ConversationSummary => c !== null);
}

export async function getConversation(conversationId: string, meId: string) {
  if (!Types.ObjectId.isValid(conversationId)) return null;
  const row = await Conversation.findOne({ _id: conversationId, participants: meId }).populate("participants", USER_SUMMARY).lean();
  if (!row) return null;
  const other = toPlain<UserSummary[]>(row.participants).find((p) => p && p._id !== meId);
  return other ? { _id: String(row._id), other } : null;
}

/** Newest page by default; `before` loads older messages, `after` polls for newer ones. Always returned oldest first. */
export async function listMessages(conversationId: string, meId: string, opts: { before?: string; after?: string; limit?: number } = {}) {
  await requireMembership(conversationId, meId);
  const limit = opts.limit ?? 30;
  const filter: Record<string, unknown> = { conversation: conversationId };
  if (opts.after) {
    filter._id = { $gt: new Types.ObjectId(opts.after) };
    const rows = await Message.find(filter).sort({ _id: 1 }).limit(100).populate("product", PRODUCT_SHARE).lean();
    return { items: toPlain<ChatMessage[]>(rows), hasMore: false };
  }
  if (opts.before) filter._id = { $lt: new Types.ObjectId(opts.before) };
  const rows = await Message.find(filter).sort({ _id: -1 }).limit(limit + 1).populate("product", PRODUCT_SHARE).lean();
  return { items: toPlain<ChatMessage[]>(rows.slice(0, limit).reverse()), hasMore: rows.length > limit };
}

export async function sendMessage(conversationId: string, meId: string, body: string, productId?: string | null) {
  await requireMembership(conversationId, meId);
  if (productId && !(await Product.exists({ _id: productId, status: "active" }))) {
    throw new ApiError(400, "errors.productGone");
  }
  const message = await Message.create({ conversation: conversationId, sender: meId, body, product: productId || undefined });
  await Conversation.updateOne(
    { _id: conversationId },
    { $set: { lastMessage: { body, sender: meId }, lastMessageAt: message.get("createdAt") } },
  );
  const populated = await Message.findById(message._id).populate("product", PRODUCT_SHARE).lean();
  return toPlain<ChatMessage>(populated);
}

export async function markConversationRead(conversationId: string, meId: string) {
  await requireMembership(conversationId, meId);
  await Message.updateMany({ conversation: conversationId, readAt: null, sender: { $ne: meId } }, { $set: { readAt: new Date() } });
}

export async function unreadMessagesCount(meId: string) {
  const ids = await Conversation.find({ participants: meId, lastMessageAt: { $ne: null } }).distinct("_id");
  if (ids.length === 0) return 0;
  return Message.countDocuments({ conversation: { $in: ids }, readAt: null, sender: { $ne: meId } });
}
