import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { batch } from '@/lib/db';
import { loadSounds, drawStratified } from '@/lib/sounds';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const participant: string = (body.participant || '').trim();

  if (!participant) {
    return NextResponse.json({ error: 'Identifiant requis' }, { status: 400 });
  }

  const pool = loadSounds();
  if (pool.length === 0) {
    return NextResponse.json(
      { error: 'Aucun fichier audio trouvé dans public/sounds/' },
      { status: 500 }
    );
  }

  const drawn = drawStratified(pool);
  const id = randomBytes(5).toString('hex');
  const now = new Date().toISOString();

  const stmts = [
    {
      sql: `INSERT INTO sessions
              (id, participant, started_at, sound_ids,
               sexe, experience_lauze, echantillons,
               casque, modele_casque, volume_ecoute, environnement_sonore)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id, participant, now, JSON.stringify(drawn.map(s => s.filename)),
        body.sexe ?? null,
        body.experience_lauze ?? null,
        body.echantillons ?? null,
        body.casque ?? null,
        body.modele_casque ?? null,
        body.volume_ecoute ?? null,
        body.environnement_sonore ?? null,
      ],
    },
    ...drawn.map((s, i) => ({
      sql: 'INSERT INTO sound_responses (session_id, sound_idx, filename, saved_at) VALUES (?, ?, ?, ?)',
      args: [id, i, s.filename, now],
    })),
  ];

  await batch(stmts);

  return NextResponse.json({ id, sounds: drawn });
}
