import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { query, batch } from '@/lib/db';
import { loadSounds, selectForExpert } from '@/lib/sounds';
import { getExpert } from '@/lib/experts';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const participant: string = (body.participant || '').trim();

  if (!participant) {
    return NextResponse.json({ error: 'Identifiant requis' }, { status: 400 });
  }

  const expertId = typeof body.expert_id === 'number' ? body.expert_id : null;
  const expert = expertId !== null ? getExpert(expertId) : undefined;

  if (!expert) {
    return NextResponse.json({ error: 'Sélection de l\'expert requise' }, { status: 400 });
  }

  const existing = await query('SELECT id FROM sessions WHERE expert_id = ? LIMIT 1', [expertId]);
  if (existing.rows.length > 0) {
    return NextResponse.json(
      { error: `${expert.name} a déjà réalisé cette évaluation.` },
      { status: 409 }
    );
  }

  const pool = loadSounds();
  if (pool.length === 0) {
    return NextResponse.json(
      { error: 'Aucun fichier audio trouvé dans public/sounds/' },
      { status: 500 }
    );
  }

  const drawn = selectForExpert(pool, expert.sounds);
  if (drawn.length === 0) {
    return NextResponse.json(
      { error: `Aucun son valide n'est attribué à ${expert.name}. Vérifiez lib/experts.json.` },
      { status: 500 }
    );
  }

  const id = randomBytes(5).toString('hex');
  const now = new Date().toISOString();

  const stmts = [
    {
      sql: `INSERT INTO sessions
              (id, participant, started_at, sound_ids,
               sexe, experience_lauze, echantillons,
               casque, modele_casque, volume_ecoute, environnement_sonore,
               expert_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id, participant, now, JSON.stringify(drawn.map(s => s.filename)),
        body.sexe ?? null,
        body.experience_lauze ?? null,
        body.echantillons ?? null,
        body.casque ?? null,
        body.modele_casque ?? null,
        body.volume_ecoute ?? null,
        body.environnement_sonore ?? null,
        expertId,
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
