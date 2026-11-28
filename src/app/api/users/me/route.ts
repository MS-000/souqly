import { route, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { profileSchema } from "@/lib/validation";
import { updateProfile } from "@/server/services/user.service";

export const PATCH = route(async (req) => {
  const me = await requireUser();
  const input = await parseBody(req, profileSchema);
  return { user: await updateProfile(me.id, input) };
});
