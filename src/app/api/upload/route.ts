import { route, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { storeUpload } from "@/lib/storage";

/** Tells the browser how to upload: directly to Vercel Blob, or through this route. */
export const GET = route(async () => ({ mode: env.blobEnabled ? "blob" : "server" }));

export const POST = route(async (req) => {
  const me = await requireUser();
  rateLimit(`upload:${me.id}`, 60, 60 * 60 * 1000);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "errors.noFile");
  return storeUpload(file);
});
