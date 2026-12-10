import { getDb } from "./db";
import { normalizeRegion } from "./constants";
import type { ItemKind } from "./types";

type FieldType = "text" | "int" | "real" | "bool" | "rotation";

/** Colonnes autorisées (liste blanche) pour chaque table. */
const PHOTO_FIELDS: Record<string, FieldType> = {
  photo_front: "text",
  photo_back: "text",
  photo_detail: "text",
  rotation_front: "rotation",
  rotation_back: "rotation",
  rotation_detail: "rotation",
};

const COMMON_FIELDS: Record<string, FieldType> = {
  platform_id: "int",
  region: "text",
  condition: "text",
  version: "text",
  release_year: "int",
  is_tested: "bool",
  is_boxed: "bool",
  has_manual: "bool",
  location: "text",
  acquisition_date: "text",
  acquisition_price: "real",
  estimated_value: "real",
  notes: "text",
  status: "text",
  ...PHOTO_FIELDS,
};

export const TABLES = {
  hardware: {
    table: "hardware",
    required: "name",
    fields: {
      ...COMMON_FIELDS,
      name: "text",
      serial_number: "text",
      type: "text",
      modifications: "text",
      accessories: "text",
    } as Record<string, FieldType>,
  },
  games: {
    table: "games",
    required: "title",
    fields: {
      ...COMMON_FIELDS,
      title: "text",
      publisher: "text",
      developer: "text",
      genre: "text",
      support_type: "text",
      language: "text",
      sku_code: "text",
      barcode: "text",
      is_cib: "bool",
      condition_detail: "text",
      rarity: "text",
      source: "text",
      modification: "text",
    } as Record<string, FieldType>,
  },
} as const;

export class ValidationError extends Error {}

function coerce(type: FieldType, value: unknown): string | number | null {
  if (value === undefined || value === null || value === "") {
    return type === "bool" || type === "rotation" ? 0 : null;
  }
  switch (type) {
    case "text":
      return String(value).trim() || null;
    case "int": {
      const n = Number(value);
      return Number.isFinite(n) ? Math.trunc(n) : null;
    }
    case "real": {
      const n = Number(String(value).replace(",", "."));
      return Number.isFinite(n) ? n : null;
    }
    case "bool":
      return value === true || value === 1 || /^(1|true|oui|yes|vrai|x|✓)$/i.test(String(value).trim()) ? 1 : 0;
    case "rotation": {
      const n = Number(value);
      return [0, 90, 180, 270].includes(n) ? n : 0;
    }
  }
}

/**
 * Ne garde que les colonnes connues et convertit les valeurs.
 * En mode "partial" (modification), seules les clés présentes dans le corps sont renvoyées.
 */
export function sanitize(
  kind: ItemKind,
  body: unknown,
  mode: "create" | "partial"
): Record<string, string | number | null> {
  if (!body || typeof body !== "object") throw new ValidationError("Corps de requête invalide");
  const input = { ...(body as Record<string, unknown>) };
  const cfg = TABLES[kind];

  // Compatibilité : l'ancien formulaire d'ajout envoyait "name" pour un jeu.
  if (kind === "games" && input.title === undefined && input.name !== undefined) {
    input.title = input.name;
  }
  if ("region" in input) input.region = normalizeRegion(input.region);

  const out: Record<string, string | number | null> = {};
  for (const [col, type] of Object.entries(cfg.fields)) {
    if (mode === "partial" && !(col in input)) continue;
    out[col] = coerce(type, input[col]);
  }

  if (mode === "create" && !out[cfg.required]) {
    throw new ValidationError(`Le champ « ${cfg.required} » est obligatoire`);
  }
  if (mode === "partial" && cfg.required in out && !out[cfg.required]) {
    throw new ValidationError(`Le champ « ${cfg.required} » ne peut pas être vide`);
  }
  return out;
}

const SELECT = (table: string) => `
  SELECT ${table}.*,
         platforms.name AS platform_name,
         platforms.brand_id AS brand_id,
         brands.name AS brand_name
  FROM ${table}
  LEFT JOIN platforms ON ${table}.platform_id = platforms.id
  LEFT JOIN brands ON platforms.brand_id = brands.id`;

export async function listItems(kind: ItemKind) {
  const { table } = TABLES[kind];
  const res = await getDb().execute(`${SELECT(table)} ORDER BY ${table}.created_at DESC, ${table}.id DESC`);
  return res.rows;
}

export async function getItem(kind: ItemKind, id: number) {
  const { table } = TABLES[kind];
  const res = await getDb().execute({ sql: `${SELECT(table)} WHERE ${table}.id = ?`, args: [id] });
  return res.rows[0] ?? null;
}

export async function createItem(kind: ItemKind, body: unknown) {
  const { table } = TABLES[kind];
  const data = sanitize(kind, body, "create");
  const cols = Object.keys(data);
  const res = await getDb().execute({
    sql: `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")}) RETURNING id`,
    args: cols.map((c) => data[c]),
  });
  return Number(res.rows[0].id);
}

export async function updateItem(kind: ItemKind, id: number, body: unknown) {
  const { table } = TABLES[kind];
  const data = sanitize(kind, body, "partial");
  const cols = Object.keys(data);
  if (cols.length === 0) throw new ValidationError("Aucun champ à modifier");
  const res = await getDb().execute({
    sql: `UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`,
    args: [...cols.map((c) => data[c]), id],
  });
  return res.rowsAffected > 0;
}

export async function deleteItem(kind: ItemKind, id: number) {
  const { table } = TABLES[kind];
  const res = await getDb().execute({ sql: `DELETE FROM ${table} WHERE id = ?`, args: [id] });
  return res.rowsAffected > 0;
}
