import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import mongoose from "mongoose";
import { LOCALE_COOKIE, resolveLocale } from "@/i18n/config";
import { createTranslator, type I18n } from "@/i18n/translator";
import { connectDB } from "./db";
import { env } from "./env";
import { ApiError } from "./api-error";

export { ApiError };

type RouteContext<P> = { params: Promise<P> };

function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, "errors.origin");
  }
  if (originHost !== host) throw new ApiError(403, "errors.origin");
}

export function requestI18n(req: NextRequest) {
  return createTranslator(resolveLocale(req.cookies.get(LOCALE_COOKIE)?.value, req.headers.get("accept-language")));
}

/** Wraps a route handler: CSRF origin check, DB connection, JSON responses and translated error mapping. */
export function route<P = Record<string, string>>(fn: (req: NextRequest, params: P) => Promise<unknown>) {
  return async (req: NextRequest, ctx: RouteContext<P>) => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req);
      await connectDB();
      const params = ctx?.params ? await ctx.params : ({} as P);
      const result = await fn(req, params);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (error) {
      return errorResponse(error, requestI18n(req));
    }
  };
}

function translateFields(fields: Record<string, string> | undefined, i18n: I18n) {
  if (!fields) return undefined;
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, i18n.tx(v)]));
}

export function errorResponse(error: unknown, i18n: I18n) {
  const { tx } = i18n;
  if (error instanceof ApiError) {
    return NextResponse.json({ error: tx(error.key, error.params), fields: translateFields(error.fields, i18n) }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "_";
      fields[key] ??= tx(issue.message);
    }
    return NextResponse.json({ error: Object.values(fields)[0] ?? tx("errors.invalidData"), fields }, { status: 400 });
  }
  if (error instanceof mongoose.Error.CastError) {
    return NextResponse.json({ error: tx("errors.notFound") }, { status: 404 });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    return NextResponse.json({ error: tx("errors.invalidData") }, { status: 400 });
  }
  if (typeof error === "object" && error && "code" in error && (error as { code: number }).code === 11000) {
    const key = Object.keys((error as { keyPattern?: object }).keyPattern ?? {})[0] ?? "_";
    return NextResponse.json({ error: tx("errors.duplicate"), fields: { [key]: tx("errors.duplicate") } }, { status: 409 });
  }
  console.error("[api]", error);
  return NextResponse.json(
    { error: env.isProd ? tx("errors.internal") : String((error as Error)?.message ?? error) },
    { status: 500 },
  );
}

export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "errors.invalidJson");
  }
  return schema.parse(json);
}

export function isObjectId(id: unknown): id is string {
  return typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
}

export function assertObjectId(id: string) {
  if (!isObjectId(id)) throw new ApiError(404, "errors.notFound");
}
