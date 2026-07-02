import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

interface P1Row {
  play_count: number;
  free_words: string | null;
  free_definitions: string | null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; idx: string }> }
) {
  const { id, idx: idxStr } = await params;
  const body = await req.json().catch(() => ({}));
  const soundIdx = parseInt(idxStr, 10);

  const result = await query(
    'SELECT play_count, free_words, free_definitions FROM phase1_responses WHERE session_id = ? AND sound_idx = ?',
    [id, soundIdx]
  );
  const existing = result.rows[0] as unknown as P1Row | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Session ou son introuvable' }, { status: 404 });
  }

  await query(
    `UPDATE phase1_responses
     SET play_count = ?, free_words = ?, free_definitions = ?, saved_at = ?
     WHERE session_id = ? AND sound_idx = ?`,
    [
      body.play_count ?? existing.play_count,
      body.free_words ?? existing.free_words,
      body.free_definitions ?? existing.free_definitions,
      new Date().toISOString(),
      id,
      soundIdx,
    ]
  );

  return NextResponse.json({ ok: true });
}
