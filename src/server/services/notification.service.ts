import "server-only";
import type { Types } from "mongoose";
import { Notification, type NotificationType } from "@/models";
import { toPlain } from "@/lib/utils";
import type { Messages } from "@/i18n/dictionaries/fr";
import { createTranslator, type TParams } from "@/i18n/translator";
import type { Notification as NotificationDTO, Paginated } from "@/types";
import { USER_SUMMARY, pageArgs, paginate } from "./projections";

type Id = string | Types.ObjectId;
export type NotificationKey = keyof Messages["notif"];

const fallback = createTranslator("fr");

/** Stores a notification as a translation key + params; `text` keeps a French rendering as fallback. */
export async function notify(input: {
  recipient: Id;
  actor?: Id;
  type: NotificationType;
  key: NotificationKey;
  params?: TParams;
  link?: string;
  post?: Id;
  order?: Id;
}) {
  if (input.actor && String(input.actor) === String(input.recipient)) return;
  try {
    await Notification.create({ ...input, text: fallback.tx(`notif.${input.key}`, input.params) });
  } catch (error) {
    // A failed notification must never break the action that triggered it.
    console.error("[notify]", error);
  }
}

export async function listNotifications(userId: string, page = 1, limit = 30): Promise<Paginated<NotificationDTO>> {
  const rows = await Notification.find({ recipient: userId })
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(pageArgs(page, limit).limit)
    .populate("actor", USER_SUMMARY)
    .lean();
  return paginate(toPlain<NotificationDTO[]>(rows), page, limit);
}

export function unreadCount(userId: string) {
  return Notification.countDocuments({ recipient: userId, read: false });
}

export async function markAllRead(userId: string) {
  await Notification.updateMany({ recipient: userId, read: false }, { $set: { read: true } });
}

export async function markRead(userId: string, id: string) {
  await Notification.updateOne({ _id: id, recipient: userId }, { $set: { read: true } });
}
