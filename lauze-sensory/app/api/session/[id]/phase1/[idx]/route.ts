import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { SLIDER_KEYS, TEXT_KEYS, RADIO_KEYS } from '@/lib/questionnaire';

type SqlArg = string | number | null;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; idx: string }> }
) {
  const { id, idx: idxStr } = await params;
  const soundIdx = parseInt(idxStr, 10);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b: any = await req.json().catch(() => ({}));

  const existing = (await query(
    'SELECT id FROM sound_responses WHERE session_id = ? AND sound_idx = ?',
    [id, soundIdx]
  )).rows[0];

  if (!existing) {
    return NextResponse.json({ error: 'Son introuvable' }, { status: 404 });
  }

  // Colonnes et valeurs, générées à partir de la définition du questionnaire.
  const setClauses: string[] = ['play_count = ?'];
  const args: SqlArg[] = [b.play_count ?? 0];

  for (const k of SLIDER_KEYS) {
    setClauses.push(`${k} = ?`, `${k}_t = ?`);
    args.push(b[k] ?? null, b[`${k}_t`] ?? 0);
  }
  for (const k of TEXT_KEYS) {
    setClauses.push(`${k} = ?`);
    args.push(b[k] ?? null);
  }
  for (const k of RADIO_KEYS) {
    setClauses.push(`${k} = ?`);
    args.push(b[k] ?? null);
  }
  setClauses.push('mots = ?', 'diagnostic = ?', 'saved_at = ?');
  args.push(b.mots ?? null, b.diagnostic ?? null, new Date().toISOString());

  args.push(id, soundIdx);

  await query(
    `UPDATE sound_responses SET ${setClauses.join(', ')}
     WHERE session_id = ? AND sound_idx = ?`,
    args
  );

  return NextResponse.json({ ok: true });
}
