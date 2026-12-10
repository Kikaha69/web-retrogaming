/** Lecture / écriture CSV minimale, sans dépendance. Compatible Excel français (";" + BOM UTF-8). */

export const BOM = "﻿";

/** Devine le séparateur d'après la première ligne : ";" (Excel FR), "," ou tabulation. */
function detectSeparator(text: string): string {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const counts = [";", ",", "\t"].map((s) => [s, first.split(s).length - 1] as const);
  const best = counts.sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : ";";
}

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, "");
  const sep = detectSeparator(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += c;
    } else if (c === '"' && cell === "") {
      quoted = true;
    } else if (c === sep) {
      row.push(cell); cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      rows.push(row); row = [];
    } else cell += c;
  }
  if (cell !== "" || row.length > 0) { row.push(cell); rows.push(row); }

  // Ignore les lignes totalement vides (fréquent en fin de fichier Excel)
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

function escapeCell(value: string | number | null | undefined, sep: string): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /["\r\n]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number | null | undefined)[][], sep = ";"): string {
  return BOM + rows.map((r) => r.map((c) => escapeCell(c, sep)).join(sep)).join("\r\n") + "\r\n";
}
