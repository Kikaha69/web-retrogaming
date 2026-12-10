import { NextResponse } from "next/server";
import { importCsv } from "@/lib/transfer";
import { handleError, requireAuth } from "@/lib/http";
import { ValidationError } from "@/lib/items";

export const dynamic = "force-dynamic";

const MAX_CHARS = 3_000_000;

/** POST /api/import { kind, csv, dryRun, skipDuplicates } : analyse (dryRun) ou importe un fichier CSV. */
export async function POST(req: Request) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body.csv !== "string") throw new ValidationError("Fichier manquant");
    if (body.csv.length > MAX_CHARS) throw new ValidationError("Fichier trop volumineux (3 Mo maximum).");
    const report = await importCsv(body.kind === "games" ? "games" : "hardware", body.csv, {
      dryRun: body.dryRun !== false, // par défaut : simple analyse, rien n'est écrit
      skipDuplicates: body.skipDuplicates !== false,
    });
    return NextResponse.json(report);
  } catch (e) {
    return handleError(e, "import");
  }
}
