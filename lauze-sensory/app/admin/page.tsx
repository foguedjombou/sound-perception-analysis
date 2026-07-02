import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyAdminCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import AdminDashboard from '@/app/components/AdminDashboard';

interface SessionRow {
  id: string;
  participant: string;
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
    `SELECT id, participant, started_at, completed_at, sound_ids
     FROM sessions ORDER BY started_at DESC`
  );
  const sessions = sessionsResult.rows as unknown as SessionRow[];

  const totalsResult = await query(
    `SELECT
      COUNT(*) AS total_sessions,
      COUNT(completed_at) AS completed_sessions,
      (SELECT COALESCE(SUM(play_count),0) FROM phase1_responses) +
      (SELECT COALESCE(SUM(play_count),0) FROM phase2_responses) AS total_plays
     FROM sessions`
  );
  const totals = totalsResult.rows[0] as unknown as Totals;

  return (
    <main className="container">
      <AdminDashboard sessions={sessions} totals={totals} />
    </main>
  );
}
