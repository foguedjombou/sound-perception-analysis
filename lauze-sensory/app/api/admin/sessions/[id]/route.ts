import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminCookie } from '@/lib/auth';
import { batch } from '@/lib/db';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = req.cookies.get('admin_token')?.value;
  if (!verifyAdminCookie(token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const { id } = await params;

  await batch([
    { sql: 'DELETE FROM comparison_responses WHERE session_id = ?', args: [id] },
    { sql: 'DELETE FROM sound_responses WHERE session_id = ?', args: [id] },
    { sql: 'DELETE FROM phase2_responses WHERE session_id = ?', args: [id] },
    { sql: 'DELETE FROM phase1_responses WHERE session_id = ?', args: [id] },
    { sql: 'DELETE FROM sessions WHERE id = ?', args: [id] },
  ]);

  return NextResponse.json({ ok: true });
}
