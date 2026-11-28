import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, resolveLocale, type Locale } from "./config";
import { createTranslator } from "./translator";

export const getLocale = cache(async (): Promise<Locale> => {
  const [store, hdrs] = await Promise.all([cookies(), headers()]);
  return resolveLocale(store.get(LOCALE_COOKIE)?.value, hdrs.get("accept-language"));
});

/** Translator + formatters for server components and route handlers. */
export const getI18n = cache(async () => createTranslator(await getLocale()));
