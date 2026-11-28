import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { startConversationSchema } from "@/lib/validation";
import { listConversations, startConversation } from "@/server/services/message.service";

export const GET = route(async () => {
  const me = await requireUser();
  return { items: await listConversations(me.id) };
});

/** Opens (or reuses) the one-to-one thread with another user. */
export const POST = route(async (req) => {
  const me = await requireUser();
  rateLimit(`conversation:${me.id}`, 30, 60 * 60 * 1000);
  const { userId } = await parseBody(req, startConversationSchema);
  return { id: await startConversation(me.id, userId) };
});
