"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { photoUrl } from "@/lib/cloudinary";
import { fold, formatEuro } from "@/lib/format";
import type { Game, Hardware, ItemKind } from "@/lib/types";

type Item = Hardware | Game;

const SORTS = {
  recent: "📅 Récents",
  name: "🔤 Nom (A-Z)",
  platform: "🎮 Plateforme",
  price: "💰 Prix ↓",
  value: "📈 Valeur ↓",
  year: "🗓️ Année ↑",
} as const;
type SortKey = keyof typeof SORTS;

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });
const titleOf = (i: Item) => ("title" in i ? i.title : i.name) || "Sans nom";
const num = (n: number | null | undefined) => (n == null ? null : Number(n));

function compare(sort: SortKey, a: Item, b: Item): number {
  const byNumberDesc = (x: number | null, y: number | null) => (x == null ? 1 : y == null ? -1 : y - x);
  switch (sort) {
    case "name": return collator.compare(titleOf(a), titleOf(b));
    case "platform": return collator.compare(a.platform_name ?? "", b.platform_name ?? "") || collator.compare(titleOf(a), titleOf(b));
    case "price": return byNumberDesc(num(a.acquisition_price), num(b.acquisition_price));
    case "value": return byNumberDesc(num(a.estimated_value), num(b.estimated_value));
    case "year": {
      const x = num(a.release_year), y = num(b.release_year);
      return x == null ? 1 : y == null ? -1 : x - y;
    }
    default: return String(b.created_at).localeCompare(String(a.created_at)) || b.id - a.id;
  }
}

function haystack(i: Item): string {
  const g = i as Partial<Game>, h = i as Partial<Hardware>;
  return fold([titleOf(i), i.platform_name, i.brand_name, i.version, i.region, i.location, i.notes,
    g.publisher, g.developer, g.genre, h.serial_number, h.type].filter(Boolean).join(" "));
}

const selectCls =
  "w-full rounded-xl bg-white px-3 py-3 text-sm font-bold text-slate-700 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-500";

export default function ItemList({ kind }: { kind: ItemKind }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState(params.get("q") ?? "");

  const sort = (params.get("sort") as SortKey) in SORTS ? (params.get("sort") as SortKey) : "recent";
  const platform = params.get("platform") ?? "";
  const region = params.get("region") ?? "";
  const status = params.get("status") ?? "";

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/${kind}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Chargement impossible"))))
      .then((d) => !cancelled && setItems(Array.isArray(d) ? d : []))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [kind]);

  // Les filtres vivent dans l'adresse : on les retrouve en revenant d'une fiche.
  function setParam(key: string, value: string) {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value); else sp.delete(key);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  useEffect(() => {
    if (q === (params.get("q") ?? "")) return;
    const t = setTimeout(() => setParam("q", q.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const options = useMemo(() => {
    const uniq = (f: (i: Item) => string | null | undefined) =>
      [...new Set((items ?? []).map(f).filter((v): v is string => Boolean(v)))].sort(collator.compare);
    return { platforms: uniq((i) => i.platform_name), regions: uniq((i) => i.region), statuses: uniq((i) => i.status) };
  }, [items]);

  const visible = useMemo(() => {
    const needle = fold((params.get("q") ?? "").trim());
    return (items ?? [])
      .filter((i) =>
        (!platform || i.platform_name === platform) &&
        (!region || i.region === region) &&
        (!status || i.status === status) &&
        (!needle || haystack(i).includes(needle)))
      .sort((a, b) => compare(sort, a, b));
  }, [items, params, platform, region, status, sort]);

  const totals = useMemo(() => ({
    paid: visible.reduce((s, i) => s + (num(i.acquisition_price) ?? 0), 0),
    value: visible.reduce((s, i) => s + (num(i.estimated_value) ?? 0), 0),
  }), [visible]);

  const filtered = Boolean(platform || region || status || params.get("q"));
  const reset = () => { setQ(""); router.replace(`${pathname}?tab=${kind}`, { scroll: false }); };

  if (error) return <p className="rounded-2xl bg-red-50 p-6 text-center font-bold text-red-700">⚠️ {error}</p>;
  if (!items) return <p className="py-20 text-center font-bold text-indigo-600 animate-pulse">Chargement…</p>;

  const ratio = kind === "games" ? "aspect-[3/4]" : "aspect-square";

  return (
    <div className="space-y-5">
      {/* Recherche + filtres */}
      <div className="space-y-3 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-40">🔍</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={kind === "games" ? "Rechercher un jeu, un éditeur…" : "Rechercher une machine, un n° de série…"}
            className="w-full rounded-xl bg-slate-50 py-3 pl-11 pr-4 text-base text-slate-900 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <select aria-label="Plateforme" value={platform} onChange={(e) => setParam("platform", e.target.value)} className={selectCls}>
            <option value="">Plateformes</option>
            {options.platforms.map((v) => <option key={v}>{v}</option>)}
          </select>
          <select aria-label="Région" value={region} onChange={(e) => setParam("region", e.target.value)} className={selectCls}>
            <option value="">Régions</option>
            {options.regions.map((v) => <option key={v}>{v}</option>)}
          </select>
          <select aria-label="Statut" value={status} onChange={(e) => setParam("status", e.target.value)} className={selectCls}>
            <option value="">Statuts</option>
            {options.statuses.map((v) => <option key={v}>{v}</option>)}
          </select>
          <select aria-label="Tri" value={sort} onChange={(e) => setParam("sort", e.target.value === "recent" ? "" : e.target.value)} className={selectCls}>
            {(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>{SORTS[k]}</option>)}
          </select>
        </div>
      </div>

      {/* Totaux */}
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [String(visible.length), visible.length > 1 ? "pièces" : "pièce"],
          [formatEuro(totals.paid, true), "investi"],
          [formatEuro(totals.value, true), "valeur estimée"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-100">
            <p className="text-lg font-black text-slate-900">{v}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{l}</p>
          </div>
        ))}
      </div>
      {filtered && (
        <button onClick={reset} className="text-xs font-black uppercase tracking-widest text-indigo-600">✕ Réinitialiser les filtres</button>
      )}

      {/* Grille */}
      {visible.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white py-20 text-center">
          <p className="text-5xl">🕵️</p>
          <p className="mt-4 font-black text-slate-700">{items.length === 0 ? "Ta collection est vide" : "Rien ne correspond"}</p>
          <p className="mt-1 text-sm text-slate-400">
            {items.length === 0 ? "Ajoute ta première fiche avec le bouton en haut." : "Essaie d'autres mots ou retire un filtre."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((i) => {
            const cib = "is_cib" in i && Boolean(i.is_cib || (i.is_boxed && i.has_manual));
            const amount = num(i.estimated_value) || num(i.acquisition_price);
            return (
              <Link key={i.id} href={`/${kind}/${i.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-1 hover:shadow-lg">
                <div className={`relative ${ratio} bg-slate-100`}>
                  <img src={photoUrl(i.photo_front, i.rotation_front, 500)} alt={titleOf(i)} loading="lazy"
                    className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105" />
                  {i.region && (
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white">{i.region}</span>
                  )}
                  {cib && <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-black text-amber-600 shadow-sm">CIB</span>}
                  {i.status && i.status !== "Collection" && (
                    <span className="absolute left-2 top-2 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black text-amber-700">{i.status}</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <p className="truncate text-[10px] font-black uppercase tracking-widest text-indigo-500">{i.platform_name ?? "—"}</p>
                  <h3 className="mt-0.5 line-clamp-2 text-sm font-black leading-tight text-slate-900">{titleOf(i)}</h3>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="text-xs font-black text-emerald-600">{amount != null ? formatEuro(amount, true) : "—"}</span>
                    {Boolean(i.is_tested) && <span className="text-xs" title="Testé">✅</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
