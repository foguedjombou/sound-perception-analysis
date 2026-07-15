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
    'SELECT * FROM sound_responses WHERE session_id = ? AND sound_idx = ?',
    [id, soundIdx]
  )).rows[0] as unknown as Record<string, SqlArg> | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Son introuvable' }, { status: 404 });
  }

  // Colonnes et valeurs, générées à partir de la définition du questionnaire.
  // Cette route est partagée par plusieurs pages (page 2, pages 3-4) qui
  // n'envoient chacune que leur propre sous-ensemble de champs : toute clé
  // absente du payload conserve sa valeur déjà enregistrée en base plutôt
  // que d'être écrasée par null.
  const setClauses: string[] = ['play_count = ?'];
  const args: SqlArg[] = [b.play_count !== undefined ? b.play_count : existing.play_count];

  for (const k of SLIDER_KEYS) {
    setClauses.push(`${k} = ?`, `${k}_t = ?`);
    args.push(
      b[k] !== undefined ? b[k] : existing[k],
      b[`${k}_t`] !== undefined ? b[`${k}_t`] : existing[`${k}_t`]
    );
  }
  for (const k of TEXT_KEYS) {
    setClauses.push(`${k} = ?`);
    args.push(b[k] !== undefined ? b[k] : existing[k]);
  }
  for (const k of RADIO_KEYS) {
    setClauses.push(`${k} = ?`);
    args.push(b[k] !== undefined ? b[k] : existing[k]);
  }
  setClauses.push('mots = ?', 'diagnostic = ?', 'saved_at = ?');
  args.push(
    b.mots !== undefined ? b.mots : existing.mots,
    b.diagnostic !== undefined ? b.diagnostic : existing.diagnostic,
    new Date().toISOString()
  );

  args.push(id, soundIdx);

  await query(
    `UPDATE sound_responses SET ${setClauses.join(', ')}
     WHERE session_id = ? AND sound_idx = ?`,
    args
  );

  return NextResponse.json({ ok: true });
}
