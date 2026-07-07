import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminCookie } from '@/lib/auth';
import { query, batch } from '@/lib/db';

export async function GET(req: NextRequest) {
  const token = req.cookies.get('admin_token')?.value;
  if (!verifyAdminCookie(token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const sessionsResult = await query(`
    SELECT
      s.id,
      s.participant,
      s.started_at,
      s.completed_at,
      s.sound_ids,
      COUNT(DISTINCT p1.sound_idx) AS evaluated_phase1,
      COUNT(DISTINCT p2.sound_idx) AS evaluated_phase2
    FROM sessions s
    LEFT JOIN phase1_responses p1 ON p1.session_id = s.id AND p1.free_words IS NOT NULL AND p1.free_words != ''
    LEFT JOIN phase2_responses p2 ON p2.session_id = s.id AND p2.mat_cristallin_touched = 1
    GROUP BY s.id
    ORDER BY s.started_at DESC
  `);

  const totalsResult = await query(`
    SELECT
      COUNT(*) AS total_sessions,
      COUNT(completed_at) AS completed_sessions,
      (SELECT COALESCE(SUM(play_count),0) FROM sound_responses) AS total_plays
    FROM sessions
  `);

  const totals = totalsResult.rows[0] as unknown as {
    total_sessions: number;
    completed_sessions: number;
    total_plays: number;
  };

  return NextResponse.json({ sessions: sessionsResult.rows, totals });
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get('admin_token')?.value;
  if (!verifyAdminCookie(token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  await batch([
    { sql: 'DELETE FROM comparison_responses' },
    { sql: 'DELETE FROM sound_responses' },
    { sql: 'DELETE FROM phase2_responses' },
    { sql: 'DELETE FROM phase1_responses' },
    { sql: 'DELETE FROM sessions' },
  ]);

  return NextResponse.json({ ok: true });
}
