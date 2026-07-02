import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import EvalForm from '@/app/components/EvalForm';

interface P1Row {
  filename: string;
  play_count: number;
  free_words: string | null;
  free_definitions: string | null;
}

interface P2Row {
  mat_cristallin: number | null;
  creux_plein: number | null;
  grave_aigu: number | null;
  sourd_metallique: number | null;
  dense_leger: number | null;
  court_long: number | null;
  mat_cristallin_touched: number;
  creux_plein_touched: number;
  grave_aigu_touched: number;
  sourd_metallique_touched: number;
  dense_leger_touched: number;
  court_long_touched: number;
  comment: string | null;
}

export default async function Phase1Page({
  params,
}: {
  params: Promise<{ id: string; idx: string }>;
}) {
  const { id, idx: idxStr } = await params;
  const soundIdx = parseInt(idxStr, 10);
  if (isNaN(soundIdx) || soundIdx < 0 || soundIdx > 4) notFound();

  const p1Result = await query(
    'SELECT filename, play_count, free_words, free_definitions FROM phase1_responses WHERE session_id = ? AND sound_idx = ?',
    [id, soundIdx]
  );
  const p1 = p1Result.rows[0] as unknown as P1Row | undefined;

  if (!p1) notFound();

  const p2Result = await query(
    `SELECT
        mat_cristallin, creux_plein, grave_aigu,
        sourd_metallique, dense_leger, court_long,
        mat_cristallin_touched, creux_plein_touched, grave_aigu_touched,
        sourd_metallique_touched, dense_leger_touched, court_long_touched,
        comment
      FROM phase2_responses WHERE session_id = ? AND sound_idx = ?`,
    [id, soundIdx]
  );
  const p2 = p2Result.rows[0] as unknown as P2Row | undefined;

  const initialSliders = {
    mat_cristallin: { value: p2?.mat_cristallin ?? 5, touched: !!(p2?.mat_cristallin_touched) },
    creux_plein: { value: p2?.creux_plein ?? 5, touched: !!(p2?.creux_plein_touched) },
    grave_aigu: { value: p2?.grave_aigu ?? 5, touched: !!(p2?.grave_aigu_touched) },
    sourd_metallique: { value: p2?.sourd_metallique ?? 5, touched: !!(p2?.sourd_metallique_touched) },
    dense_leger: { value: p2?.dense_leger ?? 5, touched: !!(p2?.dense_leger_touched) },
    court_long: { value: p2?.court_long ?? 5, touched: !!(p2?.court_long_touched) },
  };

  return (
    <main className="container">
      <EvalForm
        sessionId={id}
        soundIdx={soundIdx}
        soundFilename={p1.filename}
        initialPlayCount={p1.play_count}
        initialFreeWords={p1.free_words ?? ''}
        initialFreeDefinitions={p1.free_definitions ?? ''}
        initialSliders={initialSliders}
        initialComment={p2?.comment ?? ''}
      />
    </main>
  );
}
