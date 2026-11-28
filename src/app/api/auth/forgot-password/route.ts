import { route, parseBody, requestI18n } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validation";
import { requestPasswordReset } from "@/server/services/auth.service";

export const POST = route(async (req) => {
  rateLimit(`forgot:${clientIp(req.headers)}`, 5, 15 * 60 * 1000);
  const { email } = await parseBody(req, forgotPasswordSchema);
  const i18n = requestI18n(req);
  const { devLink } = await requestPasswordReset(email, i18n);
  return { ok: true, message: i18n.t("auth.forgotSent"), devLink };
});
