/** Upload rules shared by the browser (pre-checks) and the server (enforcement). */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const ALLOWED_UPLOAD_TYPES = [...IMAGE_TYPES, ...VIDEO_TYPES];

export const MAX_UPLOAD_BYTES = { image: 8 * 1024 * 1024, video: 60 * 1024 * 1024 };

export function uploadKind(mime: string): "image" | "video" | null {
  if (IMAGE_TYPES.includes(mime)) return "image";
  if (VIDEO_TYPES.includes(mime)) return "video";
  return null;
}
