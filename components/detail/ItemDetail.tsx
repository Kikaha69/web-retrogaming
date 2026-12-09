import Link from "next/link";
import { notFound } from "next/navigation";
import { SECTIONS, SLOTS, type FieldDef } from "@/lib/form-config";
import { formatDate, formatEuro } from "@/lib/format";
import { getItem } from "@/lib/items";
import type { ItemKind } from "@/lib/types";
import PhotoGallery, { type GalleryPhoto } from "./PhotoGallery";

type Data = Record<string, unknown>;

const isEmpty = (v: unknown) => v === null || v === undefined || v === "";

function display(field: FieldDef, value: unknown): string {
  if (field.suffix === "€") return formatEuro(Number(value));
  if (field.type === "date") return formatDate(value);
  return String(value);
}

function Row({ label, children, mono }: { label: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2.5 last:border-0">
      <dt className="shrink-0 text-xs font-bold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className={`text-right text-sm font-semibold text-slate-800 ${mono ? "break-all font-mono" : ""}`}>{children}</dd>
    </div>
  );
}

export default async function ItemDetail({ kind, id }: { kind: ItemKind; id: string }) {
  const numId = Number(id);
  const row = Number.isInteger(numId) && numId > 0 ? await getItem(kind, numId) : null;
  if (!row) notFound();
  const item = row as unknown as Data;

  const title = String(item[kind === "games" ? "title" : "name"] ?? "Sans nom");
  const photos: GalleryPhoto[] = SLOTS.flatMap(({ key, label }) =>
    item[`photo_${key}`] ? [{ key, label, url: String(item[`photo_${key}`]), rotation: Number(item[`rotation_${key}`]) || 0 }] : []
  );

  const paid = item.acquisition_price == null ? null : Number(item.acquisition_price);
  const value = item.estimated_value == null ? null : Number(item.estimated_value);
  const gain = paid != null && value != null ? value - paid : null;

  const badges = [item.brand_name, item.platform_name, item.region, item.release_year].filter((b) => !isEmpty(b)).map(String);

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-10">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex items-center justify-between rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-100">
          <Link href={`/?tab=${kind}`} className="ml-2 text-sm font-bold text-slate-500 hover:text-indigo-600">← Collection</Link>
          <Link href={`/${kind}/${id}/edit`}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-black text-white shadow active:scale-95">Modifier</Link>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-5"><PhotoGallery photos={photos} alt={title} /></div>

          <div className="space-y-5 md:col-span-7">
            <header className="space-y-3 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
              <div className="flex flex-wrap gap-2">
                {badges.map((b, i) => (
                  <span key={b + i} className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${i === 1 ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>{b}</span>
                ))}
                {!isEmpty(item.status) && item.status !== "Collection" && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase text-amber-700">{String(item.status)}</span>
                )}
              </div>
              <h1 className="text-3xl font-black leading-tight tracking-tight text-indigo-950 md:text-4xl">{title}</h1>
              {!isEmpty(item.version) && <p className="font-bold text-indigo-600">{String(item.version)}</p>}
            </header>

            {SECTIONS[kind].map((section) => {
              const rows = section.fields.filter((f) => f.type !== "bool" && f.type !== "textarea" && !isEmpty(item[f.name]) && f.name !== "name" && f.name !== "title" && f.name !== "version");
              const texts = section.fields.filter((f) => f.type === "textarea" && !isEmpty(item[f.name]));
              const bools = section.fields.filter((f) => f.type === "bool");
              const isAcq = section.title === "Acquisition";
              if (!rows.length && !texts.length && !bools.length && !(isAcq && gain != null)) return null;

              return (
                <section key={section.title} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
                  <h2 className="mb-2 text-xs font-black uppercase tracking-widest text-indigo-900">{section.title}</h2>

                  {bools.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {bools.map((f) => {
                        const on = Boolean(Number(item[f.name]));
                        return (
                          <span key={f.name} className={`rounded-full px-3 py-1.5 text-xs font-bold ${on ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-slate-50 text-slate-400 line-through ring-1 ring-slate-100"}`}>
                            {on ? "✓" : "✗"} {f.label}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {rows.length > 0 && (
                    <dl>
                      {rows.map((f) => <Row key={f.name} label={f.label} mono={f.mono}>{display(f, item[f.name])}</Row>)}
                      {isAcq && gain != null && (
                        <Row label="Plus-value">
                          <span className={gain >= 0 ? "text-emerald-600" : "text-red-500"}>{gain >= 0 ? "+" : ""}{formatEuro(gain)}</span>
                        </Row>
                      )}
                    </dl>
                  )}

                  {texts.map((f) => (
                    <div key={f.name} className="mt-3 rounded-2xl border-l-4 border-indigo-200 bg-slate-50 p-4">
                      {f.label !== section.title && <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-slate-400">{f.label}</p>}
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{String(item[f.name])}</p>
                    </div>
                  ))}
                </section>
              );
            })}

            <p className="text-center text-xs text-slate-400">Ajouté le {formatDate(item.created_at) || "—"}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
