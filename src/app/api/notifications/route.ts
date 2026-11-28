import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { clampInt } from "@/lib/utils";
import { listNotifications, markAllRead } from "@/server/services/notification.service";

export const GET = route(async (req) => {
  const me = await requireUser();
  return listNotifications(me.id, clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200));
});

export const PATCH = route(async () => {
  const me = await requireUser();
  await markAllRead(me.id);
  return { ok: true };
});
