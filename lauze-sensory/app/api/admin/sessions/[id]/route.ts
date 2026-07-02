import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminCookie } from '@/lib/auth';
import db from '@/lib/db';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = req.cookies.get('admin_token')?.value;
  if (!verifyAdminCookie(token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const { id } = await params;

  const deleteSession = db.transaction(() => {
    db.prepare('DELETE FROM phase2_responses WHERE session_id = ?').run(id);
    db.prepare('DELETE FROM phase1_responses WHERE session_id = ?').run(id);
    db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
  });
  deleteSession();

  return NextResponse.json({ ok: true });
}
