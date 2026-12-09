import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { handleError, requireAuth } from "@/lib/http";
import { ValidationError } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await getDb().execute("SELECT * FROM brands ORDER BY name ASC");
    return NextResponse.json(res.rows);
  } catch (e) {
    return handleError(e, "brands GET");
  }
}

export async function POST(req: Request) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const { name } = await req.json();
    const clean = typeof name === "string" ? name.trim() : "";
    if (!clean) throw new ValidationError("Le nom est obligatoire");
    const res = await getDb().execute({
      sql: "INSERT INTO brands (name) VALUES (?) RETURNING *",
      args: [clean],
    });
    return NextResponse.json(res.rows[0], { status: 201 });
  } catch (e) {
    if (e instanceof Error && /UNIQUE/i.test(e.message)) {
      return NextResponse.json({ error: "Ce constructeur existe déjà" }, { status: 409 });
    }
    return handleError(e, "brands POST");
  }
}
