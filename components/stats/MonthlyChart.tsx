import type { MonthStat } from "@/lib/stats";
import { formatEuro } from "@/lib/format";

const label = (m: string, long = false) =>
  new Date(`${m}-01T12:00:00`).toLocaleDateString("fr-FR", long ? { month: "long", year: "numeric" } : { month: "short", year: "2-digit" });

/** Pièces acquises par mois (une seule grandeur). Le cumul est donné en texte, pas en seconde échelle. */
export default function MonthlyChart({ months, before }: { months: MonthStat[]; before: number }) {
  const max = Math.max(...months.map((m) => m.count), 1);
  const labelEvery = months.length > 12 ? 6 : months.length > 6 ? 3 : 1;
  const total = (months.at(-1)?.cumulative ?? 0);

  return (
    <div className="space-y-4">
      <div role="img" aria-label={`Pièces acquises par mois, ${months.length} mois, total ${total}`}
        className="flex h-40 items-end gap-[3px] border-b border-slate-200">
        {months.map((m) => (
          <div key={m.month} className="group flex h-full min-w-0 flex-1 items-end"
            title={`${label(m.month, true)} : ${m.count} pièce${m.count > 1 ? "s" : ""}${m.paid ? `, ${formatEuro(m.paid, true)} investis` : ""} (cumul ${m.cumulative})`}>
            <div className="w-full rounded-t-md bg-indigo-500 transition group-hover:bg-indigo-600"
              style={{ height: m.count ? `${Math.max((m.count / max) * 100, 4)}%` : "0" }} />
          </div>
        ))}
      </div>

      <div className="flex gap-[3px]" aria-hidden="true">
        {months.map((m, i) => (
          <span key={m.month} className="min-w-0 flex-1 text-center text-[10px] font-semibold text-slate-400">
            {(months.length - 1 - i) % labelEvery === 0 ? <span className="whitespace-nowrap">{label(m.month)}</span> : ""}
          </span>
        ))}
      </div>

      {before > 0 && <p className="text-xs text-slate-500">Graphique limité aux {months.length} derniers mois : {before} pièce{before > 1 ? "s" : ""} avaient été acquises avant.</p>}

      <details className="text-sm">
        <summary className="cursor-pointer font-bold text-indigo-600">Voir les chiffres</summary>
        <table className="mt-3 w-full text-left text-xs">
          <thead className="text-[10px] uppercase tracking-widest text-slate-400">
            <tr><th className="py-1">Mois</th><th className="py-1 text-right">Pièces</th><th className="py-1 text-right">Investi</th><th className="py-1 text-right">Cumul</th></tr>
          </thead>
          <tbody className="tabular-nums text-slate-700">
            {[...months].reverse().map((m) => (
              <tr key={m.month} className="border-t border-slate-100">
                <td className="py-1.5 capitalize">{label(m.month, true)}</td>
                <td className="py-1.5 text-right">{m.count}</td>
                <td className="py-1.5 text-right">{m.paid ? formatEuro(m.paid, true) : "—"}</td>
                <td className="py-1.5 text-right font-bold">{m.cumulative}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
