import { ar } from "./dictionaries/ar";
import { fr, type Messages } from "./dictionaries/fr";
import type { Locale } from "./config";

type Join<K, P> = K extends string ? (P extends string ? `${K}.${P}` : never) : never;
type Paths<T> = { [K in keyof T & string]: T[K] extends string ? K : Join<K, Paths<T[K]>> }[keyof T & string];

/** Every valid translation key, checked at compile time. */
export type TKey = Paths<Messages>;
export type TParams = Record<string, string | number | null | undefined>;

const DICTIONARIES: Record<Locale, Messages> = { fr, ar };

function lookup(messages: Messages, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    if (node && typeof node === "object" && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === "string" ? node : undefined;
}

const INTL_LOCALE: Record<Locale, string> = { fr: "fr-FR", ar: "ar-DZ-u-nu-latn" };

export function createTranslator(locale: Locale) {
  const messages = DICTIONARIES[locale];
  const intl = INTL_LOCALE[locale];
  const numberFmt = new Intl.NumberFormat(intl, { maximumFractionDigits: 0 });
  const dzd = (amount: number) => `${numberFmt.format(Math.round(amount))} ${messages.format.currency}`;

  /**
   * Untyped lookup for keys built at runtime (server error codes, notification keys).
   * Unknown keys are returned unchanged, so plain text passes through.
   * Param values starting with "@" are themselves translated (e.g. "@order.status.shipped"),
   * and a numeric `amount` param is formatted as DZD.
   */
  const tx = (key: string, params?: TParams): string => {
    const template = lookup(messages, key) ?? lookup(fr, key) ?? key;
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = params[name];
      if (value === undefined || value === null) return "";
      if (name === "amount" && typeof value === "number") return dzd(value);
      const str = String(value);
      return str.startsWith("@") ? tx(str.slice(1)) : str;
    });
  };

  const t = (key: TKey, params?: TParams) => tx(key, params);

  const f = {
    locale,
    intl,
    dzd,
    number: (n: number) => numberFmt.format(n),
    count: (n: number) => {
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
      if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
      return String(n);
    },
    timeAgo: (date: string | Date) => {
      const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
      if (seconds < 60) return messages.format.justNow;
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return tx("format.minutesAgo", { n: minutes });
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return tx("format.hoursAgo", { n: hours });
      const days = Math.floor(hours / 24);
      if (days < 7) return tx("format.daysAgo", { n: days });
      return new Date(date).toLocaleDateString(intl, { day: "numeric", month: "short", year: days > 365 ? "numeric" : undefined });
    },
    date: (date: string | Date) =>
      new Date(date).toLocaleString(intl, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }),
    dayMonth: (date: string | Date) => new Date(date).toLocaleDateString(intl, { day: "numeric", month: "short" }),
    longDay: (date: string | Date) => new Date(date).toLocaleDateString(intl, { weekday: "long", day: "numeric", month: "long" }),
    time: (date: string | Date) => new Date(date).toLocaleTimeString(intl, { hour: "2-digit", minute: "2-digit" }),
  };

  return { locale, t, tx, f };
}

export type I18n = ReturnType<typeof createTranslator>;
