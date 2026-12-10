import { NextResponse } from "next/server";
import { exportCsv } from "@/lib/transfer";
import { handleError, requireAuth } from "@/lib/http";
import type { ItemKind } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/export?kind=hardware|games[&template=1] : télécharge un fichier CSV. */
export async function GET(req: Request) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const url = new URL(req.url);
    const kind: ItemKind = url.searchParams.get("kind") === "games" ? "games" : "hardware";
    const template = url.searchParams.get("template") === "1";
    const csv = await exportCsv(kind, template);
    const day = new Date().toISOString().slice(0, 10);
    const name = `retrogaming-${kind === "games" ? "jeux" : "materiel"}-${template ? "modele" : day}.csv`;
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return handleError(e, "export");
  }
}
