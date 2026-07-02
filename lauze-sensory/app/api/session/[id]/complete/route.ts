import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  db.prepare('UPDATE sessions SET completed_at = ? WHERE id = ?').run(
    new Date().toISOString(),
    id
  );
  return NextResponse.json({ ok: true });
}
