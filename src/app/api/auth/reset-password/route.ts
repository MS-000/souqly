import { route, parseBody } from "@/lib/api";
import { createSession } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { resetPasswordSchema } from "@/lib/validation";
import { resetPassword } from "@/server/services/auth.service";

export const POST = route(async (req) => {
  rateLimit(`reset:${clientIp(req.headers)}`, 10, 15 * 60 * 1000);
  const { token, password } = await parseBody(req, resetPasswordSchema);
  const user = await resetPassword(token, password);
  await createSession(user);
  return { ok: true };
});
