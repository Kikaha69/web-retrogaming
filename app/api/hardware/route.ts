import { db } from "../../../lib/db";
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await db.execute(`
      SELECT hardware.*, platforms.name as platform_name 
      FROM hardware 
      LEFT JOIN platforms ON hardware.platform_id = platforms.id
      ORDER BY hardware.created_at DESC
    `);
    return NextResponse.json(res.rows);
  } catch (error) {
    return NextResponse.json({ error: "Erreur Hardware GET" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const res = await db.execute({
      sql: `INSERT INTO hardware (
        name, platform_id, region, condition, acquisition_price, 
        estimated_value, acquisition_date, location, notes, status, 
        type, serial_number, release_year, is_tested, is_boxed, 
        has_manual, accessories, modifications, photo_front, photo_back, 
        photo_detail, rotation_front, rotation_back, rotation_detail, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
      args: [
        data.name, data.platform_id, data.region, data.condition, data.acquisition_price,
        data.estimated_value, data.acquisition_date, data.location, data.notes, data.status,
        data.type, data.serial_number, data.release_year, data.is_tested ? 1 : 0, data.is_boxed ? 1 : 0,
        data.has_manual ? 1 : 0, data.accessories, data.modifications, data.photo_front, data.photo_back,
        data.photo_detail, data.rotation_front, data.rotation_back, data.rotation_detail, data.version
      ]
    });
    return NextResponse.json(res.rows[0]);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}