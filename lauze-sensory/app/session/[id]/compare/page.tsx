import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import ComparisonForm from '@/app/components/ComparisonForm';

interface CompRow {
  meilleure: string | null;
  moins_bonne: string | null;
}

export default async function ComparePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const sessionResult = await query(
    'SELECT sound_ids FROM sessions WHERE id = ?',
    [id]
  );
  const session = sessionResult.rows[0] as unknown as { sound_ids: string } | undefined;
  if (!session) notFound();

  const soundIds: string[] = JSON.parse(session.sound_ids);
  const labels = soundIds.map((_, i) => String(i + 1)); // 1, 2, 3…

  const compResult = await query(
    'SELECT meilleure, moins_bonne FROM comparison_responses WHERE session_id = ?',
    [id]
  );
  const existing = compResult.rows[0] as unknown as CompRow | undefined;

  return (
    <main className="container">
      <ComparisonForm
        sessionId={id}
        labels={labels}
        sounds={soundIds}
        initialMeilleure={existing?.meilleure ?? null}
        initialMoinsBonne={existing?.moins_bonne ?? null}
      />
    </main>
  );
}
