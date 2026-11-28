import { ConversationList } from "@/components/messages/conversation-list";
import { requirePageUser } from "@/lib/auth/session";
import { listConversations } from "@/server/services/message.service";

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser("/messages");
  const conversations = await listConversations(user.id);
  return (
    <div className="grid h-[calc(100dvh-4rem)] grid-cols-[minmax(0,1fr)] md:h-dvh md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[360px_minmax(0,1fr)]">
      <ConversationList initial={conversations} />
      {children}
    </div>
  );
}
