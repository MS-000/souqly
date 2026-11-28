import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { cartCount } from "@/server/services/cart.service";
import { unreadMessagesCount } from "@/server/services/message.service";
import { unreadCount } from "@/server/services/notification.service";

export const GET = route(async () => {
  const me = await getCurrentUser();
  if (!me) return { notifications: 0, cart: 0, messages: 0 };
  const [notifications, cart, messages] = await Promise.all([unreadCount(me.id), cartCount(me.id), unreadMessagesCount(me.id)]);
  return { notifications, cart, messages };
});
