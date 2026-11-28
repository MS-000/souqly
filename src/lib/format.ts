/** Locale-independent helpers. Locale-aware formatting (DZD, dates, "time ago") lives in the i18n translator (`f`). */
export function discountPercent(price: number, compareAt?: number | null) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
