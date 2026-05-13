export const dynamic = 'force-dynamic';

import { db } from "../../../lib/db";
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await db.execute(`
      SELECT games.*, platforms.name as platform_name 
      FROM games 
      LEFT JOIN platforms ON games.platform_id = platforms.id
      ORDER BY games.created_at DESC
    `);
    return NextResponse.json(res.rows);
  } catch (error) {
    return NextResponse.json({ error: "Erreur Games GET" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const res = await db.execute({
      sql: `INSERT INTO games (
        title, platform_id, region, condition, acquisition_price, 
        estimated_value, acquisition_date, location, notes, status, 
        publisher, genre, version, is_cib, support_type, is_boxed, 
        has_manual, is_tested, photo_front, photo_back, photo_detail, 
        rotation_front, rotation_back, rotation_detail
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
      args: [
        data.name, data.platform_id, data.region, data.condition, data.acquisition_price,
        data.estimated_value, data.acquisition_date, data.location, data.notes, data.status,
        data.publisher, data.genre, data.version, data.is_cib ? 1 : 0, data.support_type, data.is_boxed ? 1 : 0,
        data.has_manual ? 1 : 0, data.is_tested ? 1 : 0, data.photo_front, data.photo_back, data.photo_detail,
        data.rotation_front, data.rotation_back, data.rotation_detail
      ]
    });
    return NextResponse.json(res.rows[0]);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}