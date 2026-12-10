import Link from "next/link";
import MonthlyChart from "@/components/stats/MonthlyChart";
import PlatformBars, { type Metric } from "@/components/stats/PlatformBars";
import StatTile from "@/components/stats/StatTile";
import { formatEuro } from "@/lib/format";
import { listItems } from "@/lib/items";
import { computeStats, toStatRow, type RankedItem } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata = { title: "Statistiques · Ma collection retrogaming" };

const card = "space-y-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 md:p-8";
const h2 = "text-xs font-black uppercase tracking-widest text-indigo-900";
const sign = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatEuro(Math.abs(n), true)}`;
const pct = (r: number | null) => (r === null ? "—" : `${Math.round(r * 100)} %`);

function Ranking({ items, mode }: { items: RankedItem[]; mode: "value" | "gain" }) {
  if (!items.length) return <p className="text-sm text-slate-400">Pas encore de données.</p>;
  return (
    <ol className="divide-y divide-slate-100">
      {items.map((it, i) => (
        <li key={`${it.kind}-${it.id}`}>
          <Link href={`/${it.kind}/${it.id}`} className="flex items-center gap-3 py-3 hover:bg-slate-50">
            <span className="w-6 shrink-0 text-center text-sm font-black text-slate-300">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-black text-slate-900">{it.title}</span>
              <span className="block truncate text-[11px] font-bold uppercase tracking-wide text-indigo-500">{it.platform}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-sm font-black tabular-nums text-slate-900">
                {mode === "gain" ? <span className="text-emerald-600">{sign(it.gain ?? 0)}</span> : formatEuro(it.value, true)}
              </span>
              {mode === "gain" && <span className="block text-[11px] font-medium text-slate-400">valeur {formatEuro(it.value, true)}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ by?: string }> }) {
  const { by } = await searchParams;

  let stats;
  try {
    const [hw, games] = await Promise.all([listItems("hardware"), listItems("games")]);
    stats = computeStats([
      ...hw.map((r) => toStatRow("hardware", r as unknown as Record<string, unknown>)),
      ...games.map((r) => toStatRow("games", r as unknown as Record<string, unknown>)),
    ]);
  } catch (e) {
    console.error("[stats]", e);
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <p className="mx-auto max-w-md rounded-2xl bg-red-50 p-6 text-center font-bold text-red-700">⚠️ Impossible de charger les statistiques.</p>
      </main>
    );
  }

  const metric: Metric = by === "paid" || by === "count" || by === "value" ? by : stats.value > 0 ? "value" : "count";
  const metrics: [Metric, string][] = [["value", "Valeur"], ["paid", "Investi"], ["count", "Pièces"]];
  const gainTone = stats.gain > 0 ? "good" : stats.gain < 0 ? "bad" : undefined;
  const excluded = [stats.sold && `${stats.sold} vendue${stats.sold > 1 ? "s" : ""}`, stats.wished && `${stats.wished} souhaitée${stats.wished > 1 ? "s" : ""}`].filter(Boolean);

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-bold text-indigo-600 hover:text-indigo-800">← Collection</Link>
          <h1 className="text-lg font-black uppercase tracking-tight">📊 Statistiques</h1>
        </div>

        {stats.pieces === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white py-20 text-center">
            <p className="text-5xl">📊</p>
            <p className="mt-4 font-black text-slate-700">Pas encore de statistiques</p>
            <p className="mt-1 text-sm text-slate-400">Ajoute quelques fiches et elles apparaîtront ici.</p>
          </div>
        ) : (
          <>
            <section aria-label="Chiffres clés" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatTile label="Pièces" value={String(stats.pieces)} sub={`${stats.hardware} matériel · ${stats.games} jeu${stats.games > 1 ? "x" : ""}`} />
              <StatTile label="Investi" value={formatEuro(stats.paid, true)} sub={stats.missingPaid ? `${stats.missingPaid} fiche${stats.missingPaid > 1 ? "s" : ""} sans prix d'achat` : "toutes les fiches chiffrées"} />
              <StatTile label="Valeur estimée" value={formatEuro(stats.value, true)} sub={stats.missingValue ? `${stats.missingValue} fiche${stats.missingValue > 1 ? "s" : ""} sans estimation` : "toutes les fiches estimées"} />
              <StatTile label="Plus-value" value={stats.gainBasis ? sign(stats.gain) : "—"} tone={gainTone}
                sub={stats.gainBasis ? `sur ${stats.gainBasis} pièce${stats.gainBasis > 1 ? "s" : ""} chiffrée${stats.gainBasis > 1 ? "s" : ""}` : "prix et valeur à renseigner"} />
            </section>
            {excluded.length > 0 && (
              <p className="-mt-2 text-center text-xs text-slate-400">Collection actuelle : {excluded.join(" et ")} ne sont pas comptées.</p>
            )}

            <section className={card}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className={h2}>Par plateforme</h2>
                <nav aria-label="Grandeur affichée" className="flex gap-1 rounded-xl bg-slate-100 p-1">
                  {metrics.map(([m, label]) => (
                    <Link key={m} href={`/stats?by=${m}`} replace scroll={false} aria-current={metric === m ? "true" : undefined}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${metric === m ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"}`}>{label}</Link>
                  ))}
                </nav>
              </div>
              <PlatformBars platforms={stats.byPlatform} metric={metric} />
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className={card}>
                <h2 className={h2}>Les plus précieuses</h2>
                <Ranking items={stats.topValue} mode="value" />
              </section>
              <section className={card}>
                <h2 className={h2}>Meilleures plus-values</h2>
                <Ranking items={stats.topGain} mode="gain" />
              </section>
            </div>

            <section className={card}>
              <div>
                <h2 className={h2}>Évolution de la collection</h2>
                <p className="mt-1 text-xs text-slate-500">Pièces acquises par mois (date d&apos;achat, ou date d&apos;ajout à défaut).</p>
              </div>
              {stats.monthly.length ? <MonthlyChart months={stats.monthly} before={stats.monthsBefore} /> : <p className="text-sm text-slate-400">Pas encore de données.</p>}
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section className={card}>
                <h2 className={h2}>Par région</h2>
                <ul className="space-y-3">
                  {stats.byRegion.map((r) => (
                    <li key={r.name}>
                      <div className="flex justify-between text-sm font-bold"><span>{r.name}</span><span className="tabular-nums">{r.count}</span></div>
                      <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${(r.count / stats.byRegion[0].count) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              </section>
              <section className={card}>
                <h2 className={h2}>Qualité de la collection</h2>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between"><dt className="text-slate-500">Jeux complets (CIB)</dt><dd className="font-black">{pct(stats.cibRate)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Pièces testées</dt><dd className="font-black">{pct(stats.testedRate)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Fiches sans prix d&apos;achat</dt><dd className="font-black">{stats.missingPaid}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Fiches sans estimation</dt><dd className="font-black">{stats.missingValue}</dd></div>
                </dl>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
