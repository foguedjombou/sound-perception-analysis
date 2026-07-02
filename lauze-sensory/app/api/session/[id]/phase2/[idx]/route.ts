import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

interface P2Row {
  play_count: number;
  mat_cristallin: number | null;
  creux_plein: number | null;
  grave_aigu: number | null;
  sourd_metallique: number | null;
  dense_leger: number | null;
  court_long: number | null;
  mat_cristallin_touched: number;
  creux_plein_touched: number;
  grave_aigu_touched: number;
  sourd_metallique_touched: number;
  dense_leger_touched: number;
  court_long_touched: number;
  comment: string | null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; idx: string }> }
) {
  const { id, idx: idxStr } = await params;
  const body = await req.json().catch(() => ({}));
  const soundIdx = parseInt(idxStr, 10);

  const result = await query(
    `SELECT play_count,
        mat_cristallin, creux_plein, grave_aigu,
        sourd_metallique, dense_leger, court_long,
        mat_cristallin_touched, creux_plein_touched, grave_aigu_touched,
        sourd_metallique_touched, dense_leger_touched, court_long_touched,
        comment
      FROM phase2_responses WHERE session_id = ? AND sound_idx = ?`,
    [id, soundIdx]
  );
  const existing = result.rows[0] as unknown as P2Row | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Session ou son introuvable' }, { status: 404 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b: any = body;
  const boolField = (key: string, fallback: number): number =>
    b[key] !== undefined ? (b[key] ? 1 : 0) : fallback;

  await query(
    `UPDATE phase2_responses SET
      play_count = ?, comment = ?,
      mat_cristallin = ?, creux_plein = ?, grave_aigu = ?,
      sourd_metallique = ?, dense_leger = ?, court_long = ?,
      mat_cristallin_touched = ?, creux_plein_touched = ?, grave_aigu_touched = ?,
      sourd_metallique_touched = ?, dense_leger_touched = ?, court_long_touched = ?,
      saved_at = ?
    WHERE session_id = ? AND sound_idx = ?`,
    [
      b.play_count ?? existing.play_count,
      b.comment ?? existing.comment,
      b.mat_cristallin ?? existing.mat_cristallin,
      b.creux_plein ?? existing.creux_plein,
      b.grave_aigu ?? existing.grave_aigu,
      b.sourd_metallique ?? existing.sourd_metallique,
      b.dense_leger ?? existing.dense_leger,
      b.court_long ?? existing.court_long,
      boolField('mat_cristallin_touched', existing.mat_cristallin_touched),
      boolField('creux_plein_touched', existing.creux_plein_touched),
      boolField('grave_aigu_touched', existing.grave_aigu_touched),
      boolField('sourd_metallique_touched', existing.sourd_metallique_touched),
      boolField('dense_leger_touched', existing.dense_leger_touched),
      boolField('court_long_touched', existing.court_long_touched),
      new Date().toISOString(),
      id,
      soundIdx,
    ]
  );

  return NextResponse.json({ ok: true });
}
