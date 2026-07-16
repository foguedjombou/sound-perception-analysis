import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import MultiSoundForm from '@/app/components/MultiSoundForm';
import { SLIDER_KEYS, TEXT_KEYS } from '@/lib/questionnaire';

export default async function MultiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const sessionRow = await query(
    'SELECT sound_ids, phase_b_start FROM sessions WHERE id = ?',
    [id]
  );
  const sessionData = sessionRow.rows[0] as unknown as {
    sound_ids: string;
    phase_b_start: number | null;
  } | undefined;
  if (!sessionData) notFound();

  const soundIds: string[] = JSON.parse(sessionData.sound_ids);
  const total = soundIds.length;
  const phaseBStart: number = sessionData.phase_b_start ?? total;

  if (phaseBStart === 0) notFound();

  const sounds = await Promise.all(
    Array.from({ length: phaseBStart }, async (_, i) => {
      const result = await query(
        'SELECT * FROM sound_responses WHERE session_id = ? AND sound_idx = ?',
        [id, i]
      );
      const row = result.rows[0] as unknown as Record<string, unknown> | undefined;
      if (!row) notFound();

      const n = (k: string, def = 3): number => {
        const v = row[k];
        return typeof v === 'number' && !isNaN(v) ? v : def;
      };
      const b = (k: string): boolean => row[k] === 1;
      const s = (k: string): string =>
        typeof row[k] === 'string' ? (row[k] as string) : '';
      const arr = (k: string): string[] =>
        row[k] ? (JSON.parse(row[k] as string) as string[]) : [];

      const sliders: Record<string, { value: number; touched: boolean }> = {};
      for (const k of SLIDER_KEYS) {
        sliders[k] = { value: n(k), touched: b(`${k}_t`) };
      }
      const texts: Record<string, string> = {};
      for (const k of TEXT_KEYS) {
        texts[k] = s(k);
      }

      return {
        soundIdx: i,
        initial: {
          play_count: n('play_count', 0),
          filename: s('filename'),
          sliders,
          texts,
          mots: arr('mots'),
        },
      };
    })
  );

  return (
    <main className="container">
      <MultiSoundForm
        sessionId={id}
        sounds={sounds}
        phaseBStart={phaseBStart}
        total={total}
      />
    </main>
  );
}
