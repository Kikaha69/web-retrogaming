import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// 1. RÉCUPÉRER LES DONNÉES D'UN JEU (GET)
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    // ⚠️ CRUCIAL : On attend que les params soient résolus
    const { id } = await params; 

    const res = await db.execute({
      sql: `SELECT games.*, platforms.name as platform_name 
            FROM games 
            LEFT JOIN platforms ON games.platform_id = platforms.id 
            WHERE games.id = ?`,
      args: [id] // Maintenant 'id' est bien une chaîne de caractères
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Jeu introuvable" }, { status: 404 });
    }

    return NextResponse.json(res.rows[0]);
  } catch (error: any) {
    console.error("Erreur API Games GET:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. METTRE À JOUR LE JEU (PUT)
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params; // ⚠️ Idem ici
    const data = await req.json();

    await db.execute({
      sql: `UPDATE games SET 
        title = ?, 
        platform_id = ?, 
        publisher = ?, 
        developer = ?, 
        release_year = ?, 
        region = ?, 
        genre = ?, 
        support_type = ?, 
        is_boxed = ?, 
        has_manual = ?, 
        is_tested = ?, 
        acquisition_price = ?, 
        estimated_value = ?, 
        notes = ?, 
        photo_front = ?, 
        photo_back = ?, 
        photo_detail = ?, 
        rotation_front = ?, 
        rotation_back = ?, 
        rotation_detail = ?
      WHERE id = ?`,
      args: [
        data.title || "",
        data.platform_id || null,
        data.publisher || "",
        data.developer || "",
        data.release_year ? Number(data.release_year) : null,
        data.region || "PAL",
        data.genre || "",
        data.support_type || "Cartouche",
        data.is_boxed ? 1 : 0,
        data.has_manual ? 1 : 0,
        data.is_tested ? 1 : 0,
        data.acquisition_price ? Number(data.acquisition_price) : 0,
        data.estimated_value ? Number(data.estimated_value) : 0,
        data.notes || "",
        data.photo_front || null,
        data.photo_back || null,
        data.photo_detail || null,
        Number(data.rotation_front) || 0,
        Number(data.rotation_back) || 0,
        Number(data.rotation_detail) || 0,
        id // L'ID bien extrait du await params
      ]
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Erreur API Games PUT:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
