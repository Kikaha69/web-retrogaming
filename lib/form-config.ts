import { CONDITIONS, HARDWARE_TYPES, REGIONS, STATUSES, SUPPORT_TYPES } from "./constants";
import type { ItemKind } from "./types";

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea" | "bool";
  options?: readonly string[];
  placeholder?: string;
  required?: boolean;
  mono?: boolean;
  wide?: boolean;
  inputMode?: "numeric" | "decimal";
  suffix?: string;
};

export type SectionDef = { title: string; fields: FieldDef[] };
export type Values = Record<string, string | boolean>;

const money = (name: string, label: string): FieldDef => ({
  name, label, type: "number", inputMode: "decimal", suffix: "€", placeholder: "0",
});

const HARDWARE: SectionDef[] = [
  {
    title: "Identification",
    fields: [
      { name: "name", label: "Nom", type: "text", required: true, wide: true, placeholder: "Ex : Super Nintendo" },
      { name: "type", label: "Type", type: "select", options: HARDWARE_TYPES },
      { name: "version", label: "Version / coloris", type: "text", placeholder: "Ex : Arctic Blue" },
      { name: "region", label: "Région", type: "select", options: REGIONS },
      { name: "release_year", label: "Année", type: "number", inputMode: "numeric", placeholder: "1995" },
      { name: "serial_number", label: "N° de série", type: "text", mono: true, wide: true },
    ],
  },
  {
    title: "État",
    fields: [
      { name: "condition", label: "État général", type: "select", options: CONDITIONS },
      { name: "status", label: "Statut", type: "select", options: STATUSES },
      { name: "is_tested", label: "Testé / fonctionne", type: "bool" },
      { name: "is_boxed", label: "Boîte", type: "bool" },
      { name: "has_manual", label: "Notice", type: "bool" },
      { name: "accessories", label: "Accessoires fournis", type: "textarea", wide: true, placeholder: "Manettes, câbles, alimentation…" },
      { name: "modifications", label: "Modifications", type: "textarea", wide: true, placeholder: "Mod RGB, changement de condensateurs…" },
    ],
  },
  {
    title: "Acquisition",
    fields: [
      { name: "acquisition_date", label: "Date d'achat", type: "date" },
      money("acquisition_price", "Prix d'achat"),
      money("estimated_value", "Valeur estimée"),
      { name: "location", label: "Rangement", type: "text", placeholder: "Étagère 2, carton…" },
    ],
  },
  {
    title: "Notes",
    fields: [{ name: "notes", label: "Notes", type: "textarea", wide: true, placeholder: "Histoire de la pièce, défauts, anecdotes…" }],
  },
];

const GAMES: SectionDef[] = [
  {
    title: "Identification",
    fields: [
      { name: "title", label: "Titre", type: "text", required: true, wide: true, placeholder: "Ex : The Legend of Zelda" },
      { name: "genre", label: "Genre", type: "text", placeholder: "Aventure, RPG…" },
      { name: "release_year", label: "Année", type: "number", inputMode: "numeric", placeholder: "1992" },
      { name: "publisher", label: "Éditeur", type: "text" },
      { name: "developer", label: "Développeur", type: "text" },
      { name: "region", label: "Région", type: "select", options: REGIONS },
      { name: "language", label: "Langue", type: "text", placeholder: "FR, EN…" },
      { name: "version", label: "Version / édition", type: "text", wide: true, placeholder: "Player's Choice, Platinum…" },
    ],
  },
  {
    title: "Support",
    fields: [
      { name: "support_type", label: "Support", type: "select", options: SUPPORT_TYPES },
      { name: "rarity", label: "Rareté", type: "text" },
      { name: "sku_code", label: "Référence (SKU)", type: "text", mono: true },
      { name: "barcode", label: "Code-barres", type: "text", mono: true, inputMode: "numeric" },
    ],
  },
  {
    title: "État",
    fields: [
      { name: "condition", label: "État général", type: "select", options: CONDITIONS },
      { name: "status", label: "Statut", type: "select", options: STATUSES },
      { name: "is_tested", label: "Testé", type: "bool" },
      { name: "is_boxed", label: "Boîte", type: "bool" },
      { name: "has_manual", label: "Notice", type: "bool" },
      { name: "is_cib", label: "Complet (CIB)", type: "bool" },
      { name: "condition_detail", label: "Détail de l'état", type: "textarea", wide: true, placeholder: "Rayures, étiquette décollée…" },
      { name: "modification", label: "Modification", type: "textarea", wide: true },
    ],
  },
  {
    title: "Acquisition",
    fields: [
      { name: "acquisition_date", label: "Date d'achat", type: "date" },
      money("acquisition_price", "Prix d'achat"),
      money("estimated_value", "Valeur estimée"),
      { name: "source", label: "Acheté où ?", type: "text", placeholder: "Brocante, eBay, Vinted…" },
      { name: "location", label: "Rangement", type: "text", wide: true },
    ],
  },
  {
    title: "Notes",
    fields: [{ name: "notes", label: "Notes", type: "textarea", wide: true }],
  },
];

export const SECTIONS: Record<ItemKind, SectionDef[]> = { hardware: HARDWARE, games: GAMES };

/** Valeurs initiales d'une nouvelle fiche. */
export function defaultValues(kind: ItemKind): Values {
  const values: Values = {};
  for (const section of SECTIONS[kind]) {
    for (const f of section.fields) values[f.name] = f.type === "bool" ? false : "";
  }
  values.region = "PAL";
  values.condition = "Très bon état";
  values.status = "Collection";
  values.acquisition_date = new Date().toISOString().slice(0, 10);
  if (kind === "hardware") values.type = "Console de salon";
  if (kind === "games") values.support_type = "Cartouche";
  return values;
}

export const SLOTS = [
  { key: "front", label: "Face" },
  { key: "back", label: "Arrière" },
  { key: "detail", label: "Détail" },
] as const;
export type SlotKey = (typeof SLOTS)[number]["key"];
