import type { Locale } from "@/i18n/config";

export function categoryName(category: { name: string; nameAr?: string | null }, locale: Locale) {
  return locale === "ar" && category.nameAr ? category.nameAr : category.name;
}
