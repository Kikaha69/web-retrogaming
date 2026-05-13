import { db } from "../../../lib/db";
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await db.execute("SELECT * FROM brands ORDER BY name ASC");
    return NextResponse.json(res.rows);
  } catch (error) {
    return NextResponse.json({ error: "Erreur Brands" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { name } = await req.json();
    const res = await db.execute({
      sql: "INSERT INTO brands (name) VALUES (?) RETURNING *",
      args: [name]
    });
    return NextResponse.json(res.rows[0]);
  } catch (error) {
    return NextResponse.json({ error: "Erreur Ajout Brand" }, { status: 500 });
  }
}