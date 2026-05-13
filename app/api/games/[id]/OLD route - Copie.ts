import { db } from "@/lib/db";
import { NextResponse } from 'next/server';

// 1. RÉCUPÉRER UN JEU PRÉCIS
export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const res = await db.execute({
      sql: `
        SELECT games.*, platforms.brand_id 
        FROM games 
        LEFT JOIN platforms ON games.platform_id = platforms.id 
        WHERE games.id = ?`,
      args: [params.id]
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Jeu non trouvé" }, { status: 404 });
    }

    return NextResponse.json(res.rows[0]);
  } catch (error) {
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// 2. METTRE À JOUR LE JEU
export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const data = await req.json();

    await db.execute({
      sql: `UPDATE games SET 
        title = ?, 
        platform_id = ?, 
        region = ?, 
        condition = ?, 
        acquisition_price = ?, 
        estimated_value = ?, 
        acquisition_date = ?, 
        location = ?, 
        notes = ?, 
        status = ?, 
        publisher = ?, 
        genre = ?, 
        version = ?, 
        is_cib = ?, 
        support_type = ?, 
        is_boxed = ?, 
        has_manual = ?, 
        is_tested = ?, 
        photo_front = ?, 
        photo_back = ?, 
        photo_detail = ?, 
        rotation_front = ?, 
        rotation_back = ?, 
        rotation_detail = ?
      WHERE id = ?`,
      args: [
        data.title, data.platform_id, data.region, data.condition, 
        data.acquisition_price, data.estimated_value, data.acquisition_date, 
        data.location, data.notes, data.status, data.publisher, 
        data.genre, data.version, 
        data.is_cib, data.support_type, data.is_boxed, 
        data.has_manual, data.is_tested, 
        data.photo_front, data.photo_back, data.photo_detail, 
        data.rotation_front, data.rotation_back, data.rotation_detail,
        params.id
      ]
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
