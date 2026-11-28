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

export async function uploadFile(file: File) {
  const form = new FormData();
  form.append("file", file);
  return api<{ url: string; kind: "image" | "video"; poster?: string }>("/api/upload", { method: "POST", body: form });
}
