"use client";
import { useEffect, useState } from "react";
import type { Brand, Platform } from "@/lib/types";

type Props = {
  brandId: string;
  platformId: string;
  onBrand: (id: string) => void;
  onPlatform: (id: string) => void;
};

const base =
  "min-w-0 flex-1 rounded-xl bg-slate-50 px-4 py-3 text-base ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-500";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Erreur");
  return json as T;
}

export default function PlatformPicker({ brandId, platformId, onBrand, onPlatform }: Props) {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [adding, setAdding] = useState<"brand" | "platform" | null>(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/brands").then((r) => r.json()).then((d) => Array.isArray(d) && setBrands(d)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!brandId) return;
    fetch(`/api/platforms?brand_id=${brandId}`)
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setPlatforms(d))
      .catch(() => {});
  }, [brandId]);

  async function confirmAdd() {
    const name = newName.trim();
    if (!name || !adding) return;
    setError(null);
    try {
      if (adding === "brand") {
        const b = await postJson<Brand>("/api/brands", { name });
        setBrands((prev) => [...prev, b].sort((a, c) => a.name.localeCompare(c.name)));
        setPlatforms([]);
        onPlatform("");
        onBrand(String(b.id));
      } else {
        const p = await postJson<Platform>("/api/platforms", { name, brand_id: Number(brandId) });
        setPlatforms((prev) => [...prev, p].sort((a, c) => a.name.localeCompare(c.name)));
        onPlatform(String(p.id));
      }
      setAdding(null);
      setNewName("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    }
  }

  const visiblePlatforms = brandId ? platforms : [];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(["brand", "platform"] as const).map((which) => {
        const isBrand = which === "brand";
        const label = isBrand ? "Constructeur" : "Plateforme";
        const disabled = !isBrand && !brandId;
        return (
          <div key={which} className="space-y-1">
            <label className="ml-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              {label} <span className="text-red-500">*</span>
            </label>
            {adding === which ? (
              <div className="flex gap-2">
                <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)}
                  placeholder={isBrand ? "Ex : Sega" : "Ex : Mega Drive"} className={`${base} ring-indigo-500`} />
                <button type="button" onClick={confirmAdd}
                  className="rounded-xl bg-emerald-500 px-4 font-bold text-white">OK</button>
                <button type="button" onClick={() => { setAdding(null); setNewName(""); setError(null); }}
                  className="rounded-xl bg-slate-100 px-3 font-bold text-slate-500" aria-label="Annuler">✕</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <select required value={isBrand ? brandId : platformId} disabled={disabled} className={base}
                  onChange={(e) => {
                    if (isBrand) { onBrand(e.target.value); onPlatform(""); setPlatforms([]); }
                    else onPlatform(e.target.value);
                  }}>
                  <option value="">Choisir…</option>
                  {(isBrand ? brands : visiblePlatforms).map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
                <button type="button" disabled={disabled} onClick={() => setAdding(which)}
                  className="rounded-xl bg-indigo-50 px-4 text-lg font-bold text-indigo-600 disabled:opacity-40"
                  aria-label={`Ajouter ${isBrand ? "un constructeur" : "une plateforme"}`}>+</button>
              </div>
            )}
          </div>
        );
      })}
      {error && <p className="text-sm font-medium text-red-600 sm:col-span-2">{error}</p>}
    </div>
  );
}
