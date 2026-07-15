import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import Page2Form from '@/app/components/Page2Form';
import { SON_SLIDER_KEYS, SON_TEXT_KEYS, PAGE2_SOUND_COUNT } from '@/lib/questionnaire';

export default async function Phase2Page({
  params,
}: {
  params: Promise<{ id: string; idx: string }>;
}) {
  const { id, idx: idxStr } = await params;
  const soundIdx = parseInt(idxStr, 10);
  // Les index 0..PAGE2_SOUND_COUNT-1 servent la Page 2 ; au-delà, c'est la Page 3.
  if (isNaN(soundIdx) || soundIdx < 0 || soundIdx >= PAGE2_SOUND_COUNT) notFound();

  const sessionRow = await query('SELECT sound_ids FROM sessions WHERE id = ?', [id]);
  const sessionData = sessionRow.rows[0] as unknown as { sound_ids: string } | undefined;
  if (!sessionData) notFound();
  const soundIds: string[] = JSON.parse(sessionData.sound_ids as string);
  const total = soundIds.length;
  if (soundIdx >= total) notFound();

  const result = await query(
    'SELECT * FROM sound_responses WHERE session_id = ? AND sound_idx = ?',
    [id, soundIdx]
  );
  const row = result.rows[0] as unknown as Record<string, unknown> | undefined;
  if (!row) notFound();

  const n = (k: string, def = 3): number => {
    const v = row[k];
    return typeof v === 'number' && !isNaN(v) ? v : def;
  };
  const b = (k: string): boolean => row[k] === 1;
  const s = (k: string): string => (typeof row[k] === 'string' ? (row[k] as string) : '');
  const arr = (k: string): string[] => (row[k] ? (JSON.parse(row[k] as string) as string[]) : []);

  const sliders: Record<string, { value: number; touched: boolean }> = {};
  for (const k of SON_SLIDER_KEYS) {
    sliders[k] = { value: n(k), touched: b(`${k}_t`) };
  }
  const texts: Record<string, string> = {};
  for (const k of SON_TEXT_KEYS) {
    texts[k] = s(k);
  }

  const initial = {
    play_count: n('play_count', 0),
    filename: s('filename'),
    sliders,
    texts,
    mots: arr('mots'),
  };

  return (
    <main className="container">
      <Page2Form sessionId={id} soundIdx={soundIdx} total={total} initial={initial} />
    </main>
  );
}
