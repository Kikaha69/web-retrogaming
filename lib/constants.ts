export const REGIONS = ["PAL", "NTSC-U", "NTSC-J", "Autre"] as const;

export const CONDITIONS = [
  "Neuf / scellé",
  "Excellent",
  "Très bon état",
  "Bon état",
  "Correct",
  "Pour pièces",
] as const;

export const HARDWARE_TYPES = [
  "Console de salon",
  "Console portable",
  "Ordinateur",
  "Accessoire",
  "Autre",
] as const;

export const SUPPORT_TYPES = [
  "Cartouche",
  "CD",
  "DVD",
  "Blu-ray",
  "Disquette",
  "Cassette",
  "Dématérialisé",
  "Autre",
] as const;

export const STATUSES = ["Collection", "À vendre", "Vendu", "Souhaité"] as const;

/** Anciennes valeurs enregistrées par d'anciens formulaires -> valeur actuelle. */
export function normalizeRegion(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const v = value.trim();
  if (/^pal/i.test(v)) return "PAL";
  return v;
}
