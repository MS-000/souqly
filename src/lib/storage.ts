import "server-only";
import { createHash, randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { env } from "./env";
import { ApiError } from "./api-error";

export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

const LIMITS = { image: 8 * 1024 * 1024, video: 60 * 1024 * 1024 };

const ALLOWED: Record<string, { kind: "image" | "video"; ext: string }> = {
  "image/jpeg": { kind: "image", ext: "jpg" },
  "image/png": { kind: "image", ext: "png" },
  "image/webp": { kind: "image", ext: "webp" },
  "video/mp4": { kind: "video", ext: "mp4" },
  "video/webm": { kind: "video", ext: "webm" },
  "video/quicktime": { kind: "video", ext: "mov" },
};

/** Checks the file signature so a renamed executable cannot pass as an image. */
function matchesSignature(buf: Buffer, mime: string) {
  const hex = buf.subarray(0, 12).toString("hex");
  switch (mime) {
    case "image/jpeg":
      return hex.startsWith("ffd8ff");
    case "image/png":
      return hex.startsWith("89504e470d0a1a0a");
    case "image/webp":
      return buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
    case "video/mp4":
    case "video/quicktime":
      return buf.subarray(4, 8).toString() === "ftyp";
    case "video/webm":
      return hex.startsWith("1a45dfa3");
    default:
      return false;
  }
}

export type StoredFile = { url: string; kind: "image" | "video"; poster?: string };

export async function storeUpload(file: File): Promise<StoredFile> {
  const type = ALLOWED[file.type];
  if (!type) throw new ApiError(415, "errors.fileFormat");
  if (file.size > LIMITS[type.kind]) {
    throw new ApiError(413, "errors.fileTooLarge", { max: LIMITS[type.kind] / 1024 / 1024 });
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesSignature(buffer, file.type)) throw new ApiError(415, "errors.fileMismatch");

  if (env.cloudinary.enabled) return uploadToCloudinary(buffer, file.type, type.kind);

  const now = new Date();
  const dir = path.join(String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, "0"));
  const name = `${randomUUID()}.${type.ext}`;
  await mkdir(path.join(UPLOAD_ROOT, dir), { recursive: true });
  await writeFile(path.join(UPLOAD_ROOT, dir, name), buffer);
  return { url: `/api/media/${dir.replace(/\\/g, "/")}/${name}`, kind: type.kind };
}

async function uploadToCloudinary(buffer: Buffer, mime: string, kind: "image" | "video"): Promise<StoredFile> {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "souqly";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`).digest("hex");
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(buffer)], { type: mime }));
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`, { method: "POST", body: form });
  if (!res.ok) {
    console.error("[cloudinary]", res.status, await res.text());
    throw new ApiError(502, "errors.mediaUpload");
  }
  const data = (await res.json()) as { secure_url: string };
  return {
    url: data.secure_url,
    kind,
    poster: kind === "video" ? data.secure_url.replace(/\.[a-z0-9]+$/i, ".jpg") : undefined,
  };
}
