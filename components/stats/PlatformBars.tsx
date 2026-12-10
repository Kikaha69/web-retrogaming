import { formatEuro } from "@/lib/format";
import type { PlatformStat } from "@/lib/stats";

export type Metric = "value" | "paid" | "count";
const MAX_ROWS = 15;

const formatMetric = (m: Metric, n: number) => (m === "count" ? `${n} pièce${n > 1 ? "s" : ""}` : formatEuro(n, true));

/** Barres horizontales : une seule grandeur (choisie) par graphique, jamais deux échelles. */
export default function PlatformBars({ platforms, metric }: { platforms: PlatformStat[]; metric: Metric }) {
  const sorted = [...platforms].sort((a, b) => b[metric] - a[metric] || b.count - a.count || a.name.localeCompare(b.name, "fr"));
  let shown = sorted.slice(0, MAX_ROWS);
  if (sorted.length > MAX_ROWS) {
    const rest = sorted.slice(MAX_ROWS - 1);
    const other: PlatformStat = rest.reduce(
      (a, p) => ({ ...a, count: a.count + p.count, hardware: a.hardware + p.hardware, games: a.games + p.games, paid: a.paid + p.paid, value: a.value + p.value }),
      { name: `Autres (${rest.length} plateformes)`, count: 0, hardware: 0, games: 0, paid: 0, value: 0 }
    );
    shown = [...sorted.slice(0, MAX_ROWS - 1), other];
  }
  const folded = sorted.length > MAX_ROWS ? shown[shown.length - 1] : null; // ligne « Autres » : pas de barre
  const max = Math.max(...shown.filter((p) => p !== folded).map((p) => p[metric]), 0);

  return (
    <ul className="space-y-4">
      {shown.map((p) => {
        const pct = max > 0 ? Math.max((p[metric] / max) * 100, p[metric] > 0 ? 2 : 0) : 0;
        const details = [
          `${p.count} pièce${p.count > 1 ? "s" : ""}`,
          metric !== "paid" && `investi ${formatEuro(p.paid, true)}`,
          metric !== "value" && `valeur ${formatEuro(p.value, true)}`,
        ].filter(Boolean).join(" · ");
        return (
          <li key={p.name} title={`${p.name} : ${p.count} pièces, ${formatEuro(p.paid)} investis, ${formatEuro(p.value)} de valeur estimée`}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate text-sm font-black text-slate-800">{p.name}</span>
              <span className="shrink-0 text-sm font-black tabular-nums text-slate-900">{formatMetric(metric, p[metric])}</span>
            </div>
            {p !== folded && (
              <div className="mt-1.5 h-2.5 w-full rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
              </div>
            )}
            <p className="mt-1 text-xs font-medium text-slate-500">{details}</p>
          </li>
        );
      })}
    </ul>
  );
}
