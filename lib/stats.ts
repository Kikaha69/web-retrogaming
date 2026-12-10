import type { ItemKind } from "./types";

export type StatRow = {
  kind: ItemKind;
  id: number;
  title: string;
  platform: string;
  region: string;
  status: string;
  paid: number | null;
  value: number | null;
  month: string; // "YYYY-MM" : date d'achat, à défaut date d'ajout
  cib: boolean;
  tested: boolean;
};

export type PlatformStat = { name: string; count: number; hardware: number; games: number; paid: number; value: number };
export type MonthStat = { month: string; count: number; paid: number; cumulative: number };
export type RankedItem = { kind: ItemKind; id: number; title: string; platform: string; value: number; gain: number | null };

export type Stats = {
  pieces: number;
  hardware: number;
  games: number;
  paid: number;
  value: number;
  gain: number;
  gainBasis: number; // nombre de pièces ayant à la fois un prix d'achat et une valeur
  sold: number;
  wished: number;
  missingPaid: number;
  missingValue: number;
  cibRate: number | null; // part des jeux complets (CIB)
  testedRate: number | null;
  byPlatform: PlatformStat[];
  byRegion: { name: string; count: number }[];
  topValue: RankedItem[];
  topGain: RankedItem[];
  monthly: MonthStat[];
  monthsBefore: number; // pièces acquises avant la fenêtre affichée
};

const SOLD = "Vendu";
const WISHED = "Souhaité";
const MONTH_WINDOW = 24;

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const monthOf = (v: unknown) => String(v ?? "").match(/^\d{4}-(0[1-9]|1[0-2])/)?.[0] ?? "";

/** Transforme une ligne de la base (matériel ou jeu) en ligne de statistiques. */
export function toStatRow(kind: ItemKind, r: Record<string, unknown>): StatRow {
  return {
    kind,
    id: Number(r.id),
    title: String((kind === "games" ? r.title : r.name) ?? "Sans nom"),
    platform: String(r.platform_name ?? "") || "Sans plateforme",
    region: String(r.region ?? "") || "Non précisée",
    status: String(r.status ?? ""),
    paid: num(r.acquisition_price),
    value: num(r.estimated_value),
    month: monthOf(r.acquisition_date) || monthOf(r.created_at),
    cib: Boolean(Number(r.is_cib)) || (Boolean(Number(r.is_boxed)) && Boolean(Number(r.has_manual))),
    tested: Boolean(Number(r.is_tested)),
  };
}

function nextMonth(m: string): string {
  const [y, mo] = m.split("-").map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
}

export function computeStats(all: StatRow[], now = new Date()): Stats {
  // Les pièces vendues et la liste de souhaits ne font pas partie de la collection actuelle.
  const rows = all.filter((r) => r.status !== SOLD && r.status !== WISHED);
  const sum = (xs: (number | null)[]) => xs.reduce<number>((s, x) => s + (x ?? 0), 0);

  const both = rows.filter((r) => r.paid !== null && r.value !== null);
  const gamesOnly = rows.filter((r) => r.kind === "games");

  const groupBy = <T>(keyFn: (r: StatRow) => string, init: (name: string) => T, add: (acc: T, r: StatRow) => void) => {
    const map = new Map<string, T>();
    for (const r of rows) {
      const k = keyFn(r);
      if (!map.has(k)) map.set(k, init(k));
      add(map.get(k)!, r);
    }
    return [...map.values()];
  };

  const byPlatform = groupBy<PlatformStat>(
    (r) => r.platform,
    (name) => ({ name, count: 0, hardware: 0, games: 0, paid: 0, value: 0 }),
    (a, r) => { a.count++; a[r.kind]++; a.paid += r.paid ?? 0; a.value += r.value ?? 0; }
  ).sort((a, b) => b.value - a.value || b.count - a.count || a.name.localeCompare(b.name, "fr"));

  const byRegion = groupBy<{ name: string; count: number }>(
    (r) => r.region, (name) => ({ name, count: 0 }), (a) => { a.count++; }
  ).sort((a, b) => b.count - a.count);

  const ranked = (r: StatRow): RankedItem => ({
    kind: r.kind, id: r.id, title: r.title, platform: r.platform, value: r.value ?? 0,
    gain: r.paid !== null && r.value !== null ? r.value - r.paid : null,
  });
  const topValue = rows.filter((r) => r.value !== null && r.value > 0).sort((a, b) => b.value! - a.value!).slice(0, 5).map(ranked);
  const topGain = both.filter((r) => r.value! - r.paid! > 0).sort((a, b) => b.value! - b.paid! - (a.value! - a.paid!)).slice(0, 5).map(ranked);

  // Évolution mensuelle : de la première acquisition jusqu'au mois en cours, sans trou.
  const perMonth = new Map<string, { count: number; paid: number }>();
  for (const r of rows) {
    if (!r.month) continue;
    const m = perMonth.get(r.month) ?? { count: 0, paid: 0 };
    m.count++; m.paid += r.paid ?? 0;
    perMonth.set(r.month, m);
  }
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const months: MonthStat[] = [];
  if (perMonth.size) {
    let cumulative = 0;
    const first = [...perMonth.keys()].sort()[0];
    for (let m = first; m <= (current > first ? current : first); m = nextMonth(m)) {
      const v = perMonth.get(m) ?? { count: 0, paid: 0 };
      cumulative += v.count;
      months.push({ month: m, count: v.count, paid: v.paid, cumulative });
    }
  }
  const monthly = months.slice(-MONTH_WINDOW);
  const monthsBefore = months.length > MONTH_WINDOW ? months[months.length - MONTH_WINDOW - 1].cumulative : 0;

  const rate = (xs: StatRow[], f: (r: StatRow) => boolean) => (xs.length ? xs.filter(f).length / xs.length : null);

  return {
    pieces: rows.length,
    hardware: rows.filter((r) => r.kind === "hardware").length,
    games: gamesOnly.length,
    paid: sum(rows.map((r) => r.paid)),
    value: sum(rows.map((r) => r.value)),
    gain: sum(both.map((r) => r.value! - r.paid!)),
    gainBasis: both.length,
    sold: all.filter((r) => r.status === SOLD).length,
    wished: all.filter((r) => r.status === WISHED).length,
    missingPaid: rows.filter((r) => r.paid === null).length,
    missingValue: rows.filter((r) => r.value === null).length,
    cibRate: rate(gamesOnly, (r) => r.cib),
    testedRate: rate(rows, (r) => r.tested),
    byPlatform, byRegion, topValue, topGain, monthly, monthsBefore,
  };
}
