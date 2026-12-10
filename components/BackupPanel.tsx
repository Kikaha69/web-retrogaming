"use client";
import { useState } from "react";
import type { ImportReport } from "@/lib/transfer";
import type { ItemKind } from "@/lib/types";

const card = "space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 md:p-8";
const h2 = "border-b pb-2 text-xs font-black uppercase tracking-widest text-indigo-900";
const btn = "rounded-xl px-5 py-3 text-sm font-black active:scale-95 disabled:opacity-40";

export default function BackupPanel() {
  const [kind, setKind] = useState<ItemKind>("games");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() { setReport(null); setError(null); }

  async function run(dryRun: boolean) {
    if (!csv) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, csv, dryRun, skipDuplicates }),
      });
      if (res.status === 401) { window.location.href = "/login?next=/backup"; return; }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Erreur pendant l'import");
      setReport(json as ImportReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setBusy(false);
    }
  }

  const kinds: [ItemKind, string][] = [["hardware", "🕹️ Matériel"], ["games", "💿 Jeux vidéo"]];
  const done = report && !report.dryRun;

  return (
    <div className="space-y-6">
      <section className={card}>
        <h2 className={h2}>Exporter ma collection</h2>
        <p className="text-sm text-slate-500">
          Télécharge un fichier CSV qui s&apos;ouvre dans Excel ou Google Sheets : c&apos;est ta sauvegarde, indépendante de la base de données.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {kinds.map(([k, label]) => (
            <a key={k} href={`/api/export?kind=${k}`} download
              className={`${btn} bg-indigo-600 text-center text-white shadow`}>
              ⬇️ {label}
            </a>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className={h2}>Importer un fichier</h2>
        <p className="text-sm text-slate-500">
          Utilise un fichier exporté ici, ou un{" "}
          <a className="font-bold text-indigo-600 underline" href={`/api/export?kind=${kind}&template=1`} download>modèle vide</a>.
          Les constructeurs et plateformes inconnus sont créés automatiquement. Rien n&apos;est écrit avant ta confirmation.
        </p>

        <div className="flex gap-1 rounded-2xl bg-slate-100 p-1.5">
          {kinds.map(([k, label]) => (
            <button key={k} type="button" onClick={() => { setKind(k); reset(); }}
              className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold ${kind === k ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"}`}>
              {label}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center hover:border-indigo-300">
          <span className="text-3xl">📄</span>
          <span className="text-sm font-bold text-slate-600">{fileName || "Choisir un fichier .csv"}</span>
          <input type="file" accept=".csv,text/csv,text/plain" hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setFileName(f.name); reset();
              setCsv(await f.text());
            }} />
        </label>

        <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
          <input type="checkbox" checked={skipDuplicates} onChange={(e) => { setSkipDuplicates(e.target.checked); reset(); }}
            className="h-5 w-5 accent-indigo-600" />
          Ignorer les fiches déjà présentes (même titre, plateforme, région et version)
        </label>

        <button type="button" disabled={!csv || busy} onClick={() => run(true)}
          className={`${btn} w-full bg-slate-900 text-white`}>
          {busy && !report ? "Analyse…" : "🔍 Analyser le fichier"}
        </button>

        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">⚠️ {error}</p>}

        {report && (
          <div className={`space-y-3 rounded-2xl p-4 text-sm ${done ? "bg-emerald-50" : "bg-slate-50"}`}>
            <p className="text-base font-black text-slate-900">
              {done ? `✅ ${report.imported} fiche(s) importée(s)` : `${report.toImport} fiche(s) à importer`}
              <span className="font-semibold text-slate-500"> sur {report.total} ligne(s)</span>
            </p>
            <ul className="space-y-1 text-slate-700">
              {report.duplicates > 0 && <li>⏭️ {report.duplicates} doublon(s) ignoré(s)</li>}
              {report.newBrands.length > 0 && <li>➕ Constructeurs créés : {report.newBrands.join(", ")}</li>}
              {report.newPlatforms.length > 0 && <li>➕ Plateformes créées : {report.newPlatforms.join(", ")}</li>}
              {report.ignoredColumns.length > 0 && <li>🙈 Colonnes ignorées : {report.ignoredColumns.join(", ")}</li>}
            </ul>
            {report.errors.length > 0 && (
              <details open className="rounded-xl bg-amber-50 p-3 text-amber-800">
                <summary className="cursor-pointer font-bold">{report.errors.length} ligne(s) refusée(s)</summary>
                <ul className="mt-2 space-y-0.5">
                  {report.errors.slice(0, 20).map((e) => <li key={e.line}>Ligne {e.line} : {e.message}</li>)}
                  {report.errors.length > 20 && <li>… et {report.errors.length - 20} autres</li>}
                </ul>
              </details>
            )}
            {!done && report.toImport > 0 && (
              <button type="button" disabled={busy} onClick={() => run(false)}
                className={`${btn} w-full bg-emerald-600 text-white shadow`}>
                {busy ? "Import…" : `✔ Importer ${report.toImport} fiche(s)`}
              </button>
            )}
            {!done && report.toImport === 0 && <p className="font-bold text-slate-500">Rien à importer.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
