import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyAdminCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import AdminDashboard from '@/app/components/AdminDashboard';

interface SessionRow {
  id: string;
  participant: string;
  expert_id: number | null;
  started_at: string;
  completed_at: string | null;
  sound_ids: string;
}

interface Totals {
  total_sessions: number;
  completed_sessions: number;
  total_plays: number | null;
}

export default async function AdminPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  if (!verifyAdminCookie(token)) redirect('/admin/login');

  const sessionsResult = await query(
    `SELECT id, participant, expert_id, started_at, completed_at, sound_ids
     FROM sessions ORDER BY started_at DESC`
  );
  const sessions: SessionRow[] = sessionsResult.rows.map(r => ({
    id: String(r.id ?? ''),
    participant: String(r.participant ?? ''),
    expert_id: r.expert_id != null ? Number(r.expert_id) : null,
    started_at: String(r.started_at ?? ''),
    completed_at: r.completed_at != null ? String(r.completed_at) : null,
    sound_ids: String(r.sound_ids ?? '[]'),
  }));

  const totalsResult = await query(
    `SELECT
      COUNT(*) AS total_sessions,
      COUNT(completed_at) AS completed_sessions,
      (SELECT COALESCE(SUM(play_count),0) FROM sound_responses) AS total_plays
     FROM sessions`
  );
  const tr = totalsResult.rows[0];
  const totals: Totals = {
    total_sessions: Number(tr?.total_sessions ?? 0),
    completed_sessions: Number(tr?.completed_sessions ?? 0),
    total_plays: tr?.total_plays != null ? Number(tr.total_plays) : null,
  };

  return (
    <main className="container">
      <AdminDashboard sessions={sessions} totals={totals} />
    </main>
  );
}
