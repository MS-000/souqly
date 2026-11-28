import type { Variant } from "@/types";

/** Variant selections are stored as a readable string, e.g. "Taille: M / Couleur: Noir". */
export function formatVariant(variants: Variant[], selection: Record<string, string>) {
  return variants.map((v) => `${v.name}: ${selection[v.name] ?? ""}`).join(" / ");
}

export function isValidVariant(variants: Variant[], value: string) {
  if (variants.length === 0) return value === "";
  const parts = value.split(" / ");
  if (parts.length !== variants.length) return false;
  return variants.every((v, i) => {
    const [name, option] = parts[i].split(": ");
    return name === v.name && v.options.includes(option);
  });
}
