import { db } from "../../../lib/db";
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const brandId = searchParams.get('brand_id');
  const res = await db.execute({
    sql: "SELECT * FROM platforms WHERE brand_id = ? ORDER BY name ASC",
    args: [brandId]
  });
  return NextResponse.json(res.rows);
}

export async function POST(req: Request) {
  const { name, brand_id, type } = await req.json();
  const res = await db.execute({
    sql: "INSERT INTO platforms (name, brand_id, type) VALUES (?, ?, ?) RETURNING *",
    args: [name, brand_id, type]
  });
  return NextResponse.json(res.rows[0]);
}