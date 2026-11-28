import "server-only";
import type { Metadata } from "next";
import { getI18n } from "./server";
import type { TKey } from "./translator";

/** `export const generateMetadata = titled("meta.cart")` for pages with a fixed, translated title. */
export function titled(key: TKey) {
  return async (): Promise<Metadata> => {
    const { t } = await getI18n();
    return { title: t(key) };
  };
}
