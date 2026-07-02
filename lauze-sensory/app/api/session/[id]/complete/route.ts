import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await query('UPDATE sessions SET completed_at = ? WHERE id = ?', [
    new Date().toISOString(),
    id,
  ]);
  return NextResponse.json({ ok: true });
}
