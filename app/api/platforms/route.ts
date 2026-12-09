import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { handleError, requireAuth } from "@/lib/http";
import { ValidationError } from "@/lib/items";

export const dynamic = "force-dynamic";

/** GET /api/platforms[?brand_id=1] : sans filtre, renvoie toutes les plateformes. */
export async function GET(req: Request) {
  try {
    const brandId = new URL(req.url).searchParams.get("brand_id");
    const res = brandId
      ? await getDb().execute({
          sql: "SELECT * FROM platforms WHERE brand_id = ? ORDER BY name ASC",
          args: [Number(brandId)],
        })
      : await getDb().execute("SELECT * FROM platforms ORDER BY name ASC");
    return NextResponse.json(res.rows);
  } catch (e) {
    return handleError(e, "platforms GET");
  }
}

export async function POST(req: Request) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const { name, brand_id, type } = await req.json();
    const clean = typeof name === "string" ? name.trim() : "";
    const brand = Number(brand_id);
    if (!clean) throw new ValidationError("Le nom est obligatoire");
    if (!Number.isInteger(brand) || brand <= 0) throw new ValidationError("Constructeur invalide");
    const res = await getDb().execute({
      sql: "INSERT INTO platforms (name, brand_id, type) VALUES (?, ?, ?) RETURNING *",
      args: [clean, brand, typeof type === "string" ? type : null],
    });
    return NextResponse.json(res.rows[0], { status: 201 });
  } catch (e) {
    return handleError(e, "platforms POST");
  }
}
