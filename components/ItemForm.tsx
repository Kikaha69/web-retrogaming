"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { normalizeRegion } from "@/lib/constants";
import { SECTIONS, SLOTS, defaultValues, type SlotKey, type Values } from "@/lib/form-config";
import type { ItemKind } from "@/lib/types";
import FieldInput from "./form/FieldInput";
import PhotoSlot, { emptyPhoto, type PhotoState } from "./form/PhotoSlot";
import PlatformPicker from "./form/PlatformPicker";

type Props = { kind: ItemKind; id?: number };
type Row = Record<string, unknown>;

const LABEL: Record<ItemKind, { one: string; icon: string; back: string }> = {
  hardware: { one: "matériel", icon: "🕹️", back: "/" },
  games: { one: "jeu", icon: "💿", back: "/" },
};

export default function ItemForm({ kind, id }: Props) {
  const router = useRouter();
  const editing = id !== undefined;

  const [values, setValues] = useState<Values>(() => defaultValues(kind));
  const [brandId, setBrandId] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [photos, setPhotos] = useState<Record<SlotKey, PhotoState>>({
    front: emptyPhoto, back: emptyPhoto, detail: emptyPhoto,
  });
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chargement de la fiche en modification
  useEffect(() => {
    if (!editing) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/${kind}/${id}`, { cache: "no-store" });
        if (!res.ok) throw new Error("Fiche introuvable");
        const item: Row = await res.json();
        if (cancelled) return;

        const next = defaultValues(kind);
        for (const key of Object.keys(next)) {
          const raw = item[key];
          next[key] = typeof next[key] === "boolean" ? Boolean(Number(raw)) : raw == null ? "" : String(raw);
        }
        next.region = normalizeRegion(item.region) ?? "";
        setValues(next);
        setBrandId(item.brand_id != null ? String(item.brand_id) : "");
        setPlatformId(item.platform_id != null ? String(item.platform_id) : "");
        setPhotos({
          front: { ...emptyPhoto, url: (item.photo_front as string) ?? null, rotation: Number(item.rotation_front) || 0 },
          back: { ...emptyPhoto, url: (item.photo_back as string) ?? null, rotation: Number(item.rotation_back) || 0 },
          detail: { ...emptyPhoto, url: (item.photo_detail as string) ?? null, rotation: Number(item.rotation_detail) || 0 },
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Erreur de chargement");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [kind, id, editing]);

  function setField(name: string, value: string | boolean) {
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!platformId) { setError("Choisis un constructeur et une plateforme."); return; }
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = { ...values, platform_id: platformId };

      for (const { key } of SLOTS) {
        const p = photos[key];
        const url = p.file ? await uploadToCloudinary(p.file) : p.url;
        payload[`photo_${key}`] = url;
        payload[`rotation_${key}`] = url ? p.rotation : 0;
      }

      const res = await fetch(editing ? `/api/${kind}/${id}` : `/api/${kind}`, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) { router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`); return; }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Erreur lors de l'enregistrement");

      const newId = editing ? id : json.id;
      router.push(`/${kind}/${newId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editing || !window.confirm("Supprimer définitivement cette fiche ?")) return;
    setSaving(true);
    const res = await fetch(`/api/${kind}/${id}`, { method: "DELETE" });
    if (res.status === 401) { router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`); return; }
    if (!res.ok) { setError("La suppression a échoué."); setSaving(false); return; }
    router.push(`/?tab=${kind}`);
    router.refresh();
  }

  if (loading) {
    return <div className="p-20 text-center font-bold text-indigo-600 animate-pulse">Chargement…</div>;
  }

  const meta = LABEL[kind];
  const backHref = editing ? `/${kind}/${id}` : `/?tab=${kind}`;

  return (
    <main className="min-h-screen bg-slate-50 pb-32 text-slate-900">
      <form onSubmit={handleSubmit} className="mx-auto max-w-5xl space-y-6 p-4 md:p-10">
        <div className="flex items-center justify-between">
          <Link href={backHref} className="font-bold text-indigo-600 hover:text-indigo-800">← Retour</Link>
          <h1 className="text-lg font-black uppercase tracking-tight">
            {meta.icon} {editing ? "Modifier" : "Ajouter"} {kind === "games" ? "un jeu" : "un matériel"}
          </h1>
        </div>

        <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm md:p-8">
          <h2 className="border-b pb-2 text-xs font-black uppercase tracking-widest text-indigo-900">Plateforme</h2>
          <PlatformPicker brandId={brandId} platformId={platformId} onBrand={setBrandId} onPlatform={setPlatformId} />
        </section>

        {SECTIONS[kind].map((section) => {
          const bools = section.fields.filter((f) => f.type === "bool");
          const others = section.fields.filter((f) => f.type !== "bool");
          return (
            <section key={section.title} className="space-y-4 rounded-3xl bg-white p-5 shadow-sm md:p-8">
              <h2 className="border-b pb-2 text-xs font-black uppercase tracking-widest text-indigo-900">{section.title}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {others.map((f) => (
                  <FieldInput key={f.name} field={f} value={values[f.name]} onChange={setField} />
                ))}
              </div>
              {bools.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {bools.map((f) => (
                    <FieldInput key={f.name} field={f} value={values[f.name]} onChange={setField} />
                  ))}
                </div>
              )}
            </section>
          );
        })}

        <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm md:p-8">
          <h2 className="border-b pb-2 text-xs font-black uppercase tracking-widest text-indigo-900">Photos</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {SLOTS.map(({ key, label }) => (
              <PhotoSlot key={key} label={label} photo={photos[key]}
                onChange={(next) => setPhotos((prev) => ({ ...prev, [key]: next }))} />
            ))}
          </div>
        </section>

        {editing && (
          <div className="text-center">
            <button type="button" onClick={handleDelete} disabled={saving}
              className="text-sm font-bold text-red-500 underline disabled:opacity-40">
              Supprimer cette fiche
            </button>
          </div>
        )}

        {/* Barre d'action fixe : toujours accessible au pouce */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-5xl flex-col gap-2">
            {error && <p role="alert" className="text-center text-sm font-bold text-red-600">{error}</p>}
            <button type="submit" disabled={saving}
              className="w-full rounded-2xl bg-indigo-600 py-4 text-base font-black uppercase tracking-widest text-white shadow-lg active:scale-[0.98] disabled:opacity-50">
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}
