import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b: any = await req.json().catch(() => ({}));

  await query(
    `INSERT INTO comparison_responses (session_id, meilleure, moins_bonne, classement, saved_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(session_id) DO UPDATE SET
       meilleure = excluded.meilleure,
       moins_bonne = excluded.moins_bonne,
       classement = excluded.classement,
       saved_at = excluded.saved_at`,
    [
      id,
      b.meilleure ?? null,
      b.moins_bonne ?? null,
      b.classement ?? null,
      new Date().toISOString(),
    ]
  );

  return NextResponse.json({ ok: true });
}
