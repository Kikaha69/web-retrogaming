const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const euroRound = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const formatEuro = (n: number | null | undefined, round = false) =>
  n == null || Number.isNaN(n) ? "—" : (round ? euroRound : euro).format(n);

export function formatDate(value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  const d = new Date(value.includes("T") || value.includes(" ") ? value.replace(" ", "T") + (value.includes("Z") ? "" : "Z") : value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Minuscules sans accents : "Éléctro" et "electro" se correspondent. */
export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
