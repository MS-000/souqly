import { route, parseBody } from "@/lib/api";
import { createSession } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";
import { registerUser } from "@/server/services/auth.service";

export const POST = route(async (req) => {
  rateLimit(`register:${clientIp(req.headers)}`, 10, 60 * 60 * 1000);
  const input = await parseBody(req, registerSchema);
  const user = await registerUser(input);
  await createSession(user);
  return { ok: true, next: input.accountType === "seller" ? "/seller/onboarding" : "/" };
});
