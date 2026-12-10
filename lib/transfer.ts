import { getDb } from "./db";
import { fold } from "./format";
import { SECTIONS, SLOTS } from "./form-config";
import { TABLES, ValidationError, listItems, sanitize } from "./items";
import { parseCsv, toCsv } from "./csv";
import type { ItemKind } from "./types";

type Col = { header: string; key: string; kind: "text" | "bool" | "number" | "money" };

/** Colonnes du fichier : mêmes libellés que le formulaire, dans le même ordre. */
export function columnsFor(kind: ItemKind): Col[] {
  const cols: Col[] = [
    { header: "Constructeur", key: "brand_name", kind: "text" },
    { header: "Plateforme", key: "platform_name", kind: "text" },
  ];
  for (const section of SECTIONS[kind]) {
    for (const f of section.fields) {
      cols.push({
        header: f.label,
        key: f.name,
        kind: f.type === "bool" ? "bool" : f.suffix === "€" ? "money" : f.type === "number" ? "number" : "text",
      });
    }
  }
  for (const { key, label } of SLOTS) cols.push({ header: `Photo ${label.toLowerCase()}`, key: `photo_${key}`, kind: "text" });
  for (const { key, label } of SLOTS) cols.push({ header: `Rotation ${label.toLowerCase()}`, key: `rotation_${key}`, kind: "number" });
  return cols;
}

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });
const titleKey = (kind: ItemKind) => TABLES[kind].required;

function cellValue(col: Col, value: unknown): string | number | null {
  if (value === null || value === undefined) return "";
  if (col.kind === "bool") return Number(value) ? "oui" : "non";
  if (col.kind === "money") return String(value).replace(".", ","); // Excel FR attend la virgule
  return value as string | number;
}

export async function exportCsv(kind: ItemKind, templateOnly = false): Promise<string> {
  const cols = columnsFor(kind);
  const header = cols.map((c) => c.header);
  if (templateOnly) return toCsv([header]);

  const rows = (await listItems(kind)) as unknown as Record<string, unknown>[];
  rows.sort(
    (a, b) =>
      collator.compare(String(a.platform_name ?? ""), String(b.platform_name ?? "")) ||
      collator.compare(String(a[titleKey(kind)] ?? ""), String(b[titleKey(kind)] ?? ""))
  );
  return toCsv([header, ...rows.map((r) => cols.map((c) => cellValue(c, r[c.key])))]);
}

/* ------------------------------------------------------------------ import */

export type ImportReport = {
  dryRun: boolean;
  total: number;
  toImport: number;
  imported: number;
  duplicates: number;
  errors: { line: number; message: string }[];
  ignoredColumns: string[];
  newBrands: string[];
  newPlatforms: string[];
};

type Platform = { id: number; name: string; brand: string };
type NewPlatform = { name: string; brand: string };

const MAX_ROWS = 5000;

export async function importCsv(
  kind: ItemKind,
  csv: string,
  opts: { dryRun: boolean; skipDuplicates: boolean }
): Promise<ImportReport> {
  const table = parseCsv(csv);
  if (table.length < 2) throw new ValidationError("Le fichier est vide ou ne contient que l'en-tête.");
  if (table.length - 1 > MAX_ROWS) throw new ValidationError(`Trop de lignes (maximum ${MAX_ROWS}).`);

  // En-têtes : on accepte les libellés français comme les noms techniques de colonnes.
  const cols = columnsFor(kind);
  const byHeader = new Map<string, Col>();
  for (const c of cols) { byHeader.set(fold(c.header), c); byHeader.set(fold(c.key), c); }
  byHeader.set("constructeur", cols[0]); byHeader.set("marque", cols[0]);
  byHeader.set("plateforme", cols[1]); byHeader.set("console", cols[1]);

  const header = table[0].map((h) => h.trim());
  const mapped = header.map((h) => byHeader.get(fold(h)) ?? null);
  const ignoredColumns = header.filter((h, i) => h && !mapped[i]);
  if (!mapped.some((c) => c?.key === "platform_name")) throw new ValidationError("Colonne « Plateforme » introuvable dans l'en-tête.");
  if (!mapped.some((c) => c?.key === titleKey(kind))) {
    throw new ValidationError(`Colonne « ${kind === "games" ? "Titre" : "Nom"} » introuvable dans l'en-tête.`);
  }

  const db = getDb();
  const brandRows = (await db.execute("SELECT id, name FROM brands")).rows;
  const platformRows = (await db.execute(
    "SELECT platforms.id, platforms.name, COALESCE(brands.name, '') AS brand FROM platforms LEFT JOIN brands ON platforms.brand_id = brands.id"
  )).rows;

  const brandIds = new Map(brandRows.map((b) => [fold(String(b.name)), Number(b.id)]));
  const platforms: Platform[] = platformRows.map((p) => ({ id: Number(p.id), name: String(p.name), brand: String(p.brand) }));
  const platformsByName = new Map<string, Platform[]>();
  for (const p of platforms) platformsByName.set(fold(p.name), [...(platformsByName.get(fold(p.name)) ?? []), p]);

  // Fiches déjà présentes : clé = titre + plateforme + région + version
  const dupKey = (title: unknown, platform: unknown, region: unknown, version: unknown) =>
    [title, platform, region, version].map((v) => fold(String(v ?? "").trim())).join("|");
  const existing = new Set(
    ((await listItems(kind)) as unknown as Record<string, unknown>[]).map((r) =>
      dupKey(r[titleKey(kind)], r.platform_name, r.region, r.version)
    )
  );

  const newBrands = new Map<string, string>(); // clé repliée -> nom d'origine
  const newPlatforms = new Map<string, NewPlatform>();
  const prepared: { data: Record<string, string | number | null>; platformRef: { id?: number; newKey?: string } }[] = [];
  const errors: ImportReport["errors"] = [];
  let duplicates = 0;
  const seen = new Set<string>();

  for (let r = 1; r < table.length; r++) {
    const line = r + 1;
    const cells = table[r];
    const obj: Record<string, unknown> = {};
    let brand = "";
    let platform = "";
    mapped.forEach((col, i) => {
      const v = (cells[i] ?? "").trim();
      if (!col) return;
      if (col.key === "brand_name") brand = v;
      else if (col.key === "platform_name") platform = v;
      else if (v !== "") obj[col.key] = v;
    });

    if (!platform) { errors.push({ line, message: "Plateforme manquante" }); continue; }
    if (!obj[titleKey(kind)]) { errors.push({ line, message: `${kind === "games" ? "Titre" : "Nom"} manquant` }); continue; }

    let data: Record<string, string | number | null>;
    try {
      data = sanitize(kind, obj, "create");
    } catch (e) {
      errors.push({ line, message: e instanceof ValidationError ? e.message : "Ligne invalide" });
      continue;
    }

    // Plateforme existante ? (avec constructeur si fourni)
    const candidates = platformsByName.get(fold(platform)) ?? [];
    const match = brand ? candidates.find((p) => fold(p.brand) === fold(brand)) : candidates[0];
    const platformRef: { id?: number; newKey?: string } = {};
    if (match) platformRef.id = match.id;
    else {
      const key = `${fold(brand)}|${fold(platform)}`;
      newPlatforms.set(key, newPlatforms.get(key) ?? { name: platform, brand });
      platformRef.newKey = key;
      if (brand && !brandIds.has(fold(brand))) newBrands.set(fold(brand), newBrands.get(fold(brand)) ?? brand);
    }

    const key = dupKey(data[titleKey(kind)], match?.name ?? platform, data.region, data.version);
    if (opts.skipDuplicates && (existing.has(key) || seen.has(key))) { duplicates++; continue; }
    seen.add(key);
    prepared.push({ data, platformRef });
  }

  const report: ImportReport = {
    dryRun: opts.dryRun,
    total: table.length - 1,
    toImport: prepared.length,
    imported: 0,
    duplicates,
    errors,
    ignoredColumns,
    newBrands: [...newBrands.values()],
    newPlatforms: [...newPlatforms.values()].map((p) => (p.brand ? `${p.brand} › ${p.name}` : p.name)),
  };
  if (opts.dryRun || prepared.length === 0) return report;

  // Écriture : constructeurs, plateformes, puis fiches en un seul lot.
  for (const [key, name] of newBrands) {
    const res = await db.execute({ sql: "INSERT INTO brands (name) VALUES (?) RETURNING id", args: [name] });
    brandIds.set(key, Number(res.rows[0].id));
  }
  const createdPlatforms = new Map<string, number>();
  for (const [key, p] of newPlatforms) {
    const res = await db.execute({
      sql: "INSERT INTO platforms (name, brand_id) VALUES (?, ?) RETURNING id",
      args: [p.name, p.brand ? brandIds.get(fold(p.brand)) ?? null : null],
    });
    createdPlatforms.set(key, Number(res.rows[0].id));
  }

  const statements = prepared.map(({ data, platformRef }) => {
    const row = { ...data, platform_id: platformRef.id ?? createdPlatforms.get(platformRef.newKey!) ?? null };
    const names = Object.keys(row);
    return {
      sql: `INSERT INTO ${TABLES[kind].table} (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`,
      args: names.map((n) => row[n as keyof typeof row]),
    };
  });
  for (let i = 0; i < statements.length; i += 200) await db.batch(statements.slice(i, i + 200), "write");

  report.imported = statements.length;
  return report;
}
