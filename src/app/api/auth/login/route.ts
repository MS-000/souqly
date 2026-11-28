import { route, parseBody } from "@/lib/api";
import { createSession } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import { authenticate } from "@/server/services/auth.service";

export const POST = route(async (req) => {
  const input = await parseBody(req, loginSchema);
  rateLimit(`login:${clientIp(req.headers)}`, 20, 15 * 60 * 1000);
  rateLimit(`login:${input.identifier.toLowerCase()}`, 8, 15 * 60 * 1000);
  const user = await authenticate(input.identifier, input.password);
  await createSession(user);
  return { ok: true };
});
