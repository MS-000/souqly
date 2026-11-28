import { MAX_UPLOAD_BYTES, uploadKind } from "./upload-rules";

export class ClientApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal };

/** Typed JSON fetch for our own API routes. Throws ClientApiError with field errors when available. */
export async function api<T = unknown>(url: string, { method = "GET", body, signal }: Options = {}): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(url, {
    method,
    signal,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fields = data.fields ?? (data.details && typeof data.details === "object" ? data.details : undefined);
    throw new ClientApiError(data.error ?? "errors.generic", res.status, fields);
  }
  return data as T;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "errors.generic";
}

type Uploaded = { url: string; kind: "image" | "video"; poster?: string };

let uploadMode: Promise<"blob" | "server"> | null = null;
const getUploadMode = () =>
  (uploadMode ??= api<{ mode: "blob" | "server" }>("/api/upload")
    .then((r) => r.mode)
    .catch(() => "server" as const));

/** Uploads a file directly to Vercel Blob when it is configured, otherwise through /api/upload. */
export async function uploadFile(file: File): Promise<Uploaded> {
  const kind = uploadKind(file.type);
  if (!kind) throw new ClientApiError("errors.fileFormat", 415);
  if (file.size > MAX_UPLOAD_BYTES[kind]) throw new ClientApiError("errors.fileTooLargeLimits", 413);

  if ((await getUploadMode()) === "blob") {
    const { upload } = await import("@vercel/blob/client");
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    try {
      const blob = await upload(`souqly/${kind}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload/blob",
        contentType: file.type,
        multipart: file.size > 5 * 1024 * 1024,
      });
      return { url: blob.url, kind };
    } catch (error) {
      throw new ClientApiError(error instanceof Error && error.message ? error.message : "errors.mediaUpload", 502);
    }
  }

  const form = new FormData();
  form.append("file", file);
  return api<Uploaded>("/api/upload", { method: "POST", body: form });
}
