import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { route, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from "@/lib/upload-rules";

/**
 * Issues short-lived tokens so the browser uploads straight to Vercel Blob
 * (serverless functions cannot receive bodies larger than ~4.5 MB).
 */
export const POST = route(async (req) => {
  if (!env.blobEnabled) throw new ApiError(404, "errors.notFound");
  const body = (await req.json()) as HandleUploadBody;
  const result = await handleUpload({
    body,
    request: req,
    onBeforeGenerateToken: async () => {
      const me = await requireUser();
      rateLimit(`upload:${me.id}`, 60, 60 * 60 * 1000);
      return {
        allowedContentTypes: ALLOWED_UPLOAD_TYPES,
        maximumSizeInBytes: MAX_UPLOAD_BYTES.video,
        addRandomSuffix: true,
        tokenPayload: JSON.stringify({ userId: me.id }),
      };
    },
    onUploadCompleted: async () => {
      // Nothing to record: the returned URL is stored when the post/product/profile is saved.
    },
  });
  return NextResponse.json(result);
});
