import { route, parseBody } from "@/lib/api";
import { createSession, requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { changePasswordSchema } from "@/lib/validation";
import { changePassword } from "@/server/services/auth.service";

export const POST = route(async (req) => {
  const me = await requireUser();
  rateLimit(`change-password:${me.id}`, 5, 15 * 60 * 1000);
  const input = await parseBody(req, changePasswordSchema);
  const user = await changePassword(me.id, input.currentPassword, input.newPassword);
  // Other sessions are invalidated by the token version bump; keep this one signed in.
  await createSession(user);
  return { ok: true };
});
