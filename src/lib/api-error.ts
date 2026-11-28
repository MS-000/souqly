import type { TParams } from "@/i18n/translator";

/**
 * Error carrying an HTTP status and a translation key (e.g. "errors.productNotFound").
 * The message is translated into the requester's language when the response is built.
 * `fields` maps form fields to translation keys for per-field errors.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public key: string,
    public params?: TParams,
    public fields?: Record<string, string>,
  ) {
    super(key);
  }
}
