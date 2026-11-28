import { notFound } from "next/navigation";
import { ChatThread } from "@/components/messages/chat-thread";
import { requirePageUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/api";
import { getProductCardById } from "@/server/services/catalog.service";
import { getConversation, listMessages } from "@/server/services/message.service";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("meta.messages");

export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ product?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requirePageUser(`/messages/${id}`);
  const conversation = await getConversation(id, user.id);
  if (!conversation) notFound();
  const [messages, attachment] = await Promise.all([
    listMessages(id, user.id),
    isObjectId(sp.product) ? getProductCardById(sp.product) : Promise.resolve(null),
  ]);
  return <ChatThread key={id} conversationId={id} other={conversation.other} initial={messages} attachment={attachment} />;
}
