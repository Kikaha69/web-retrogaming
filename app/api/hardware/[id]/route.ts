import { db } from "@/lib/db";
import { NextResponse } from 'next/server';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } } 
) {
  try {
    // 1. On s'assure de récupérer l'ID proprement, peu importe la version de Next.js
    const resolvedParams = await params;
    const id = resolvedParams.id;

    if (!id) {
      return NextResponse.json({ error: "ID manquant" }, { status: 400 });
    }

    const res = await db.execute({
      sql: `
        SELECT hardware.*, platforms.brand_id 
        FROM hardware 
        LEFT JOIN platforms ON hardware.platform_id = platforms.id 
        WHERE hardware.id = ?`,
      args: [id] // On passe l'ID extrait et nettoyé
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Non trouvé" }, { status: 404 });
    }

    return NextResponse.json(res.rows[0]);
  } catch (error: any) {
    console.error("Erreur API GET:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const resolvedParams = await params;
    const id = resolvedParams.id;
    const data = await req.json();

    // 2. On s'assure qu'aucune valeur n'est 'undefined' avant d'envoyer à Turso
    // SQLite déteste les 'undefined', il veut 'null' à la place
    const cleanValue = (val: any) => (val === undefined ? null : val);

    await db.execute({
      sql: `UPDATE hardware SET 
        name = ?, platform_id = ?, region = ?, condition = ?, 
        acquisition_price = ?, estimated_value = ?, acquisition_date = ?, 
        notes = ?, type = ?, serial_number = ?, release_year = ?, is_tested = ?, 
        is_boxed = ?, has_manual = ?, photo_front = ?, photo_back = ?, 
        photo_detail = ?, rotation_front = ?, rotation_back = ?, 
        rotation_detail = ?, version = ?
      WHERE id = ?`,
      args: [
        cleanValue(data.name), cleanValue(data.platform_id), cleanValue(data.region), 
        cleanValue(data.condition), cleanValue(data.acquisition_price), 
        cleanValue(data.estimated_value), cleanValue(data.acquisition_date), 
        cleanValue(data.notes), cleanValue(data.type), cleanValue(data.serial_number), cleanValue(data.release_year),
        data.is_tested ? 1 : 0, data.is_boxed ? 1 : 0, data.has_manual ? 1 : 0,
        cleanValue(data.photo_front), cleanValue(data.photo_back), cleanValue(data.photo_detail), 
        cleanValue(data.rotation_front) || 0, cleanValue(data.rotation_back) || 0, 
        cleanValue(data.rotation_detail) || 0, cleanValue(data.version),
        id
      ]
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Erreur API PUT:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}