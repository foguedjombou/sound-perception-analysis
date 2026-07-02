import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import db from '@/lib/db';
import { loadSounds, drawStratified } from '@/lib/sounds';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const participant: string = (body.participant || '').trim();

  if (!participant) {
    return NextResponse.json({ error: 'Prénom requis' }, { status: 400 });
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

  const insertSession = db.prepare(`
    INSERT INTO sessions (id, participant, started_at, sound_ids)
    VALUES (?, ?, ?, ?)
  `);
  const insertP1 = db.prepare(`
    INSERT INTO phase1_responses (session_id, sound_idx, filename, saved_at)
    VALUES (?, ?, ?, ?)
  `);
  const insertP2 = db.prepare(`
    INSERT INTO phase2_responses (session_id, sound_idx, filename, saved_at)
    VALUES (?, ?, ?, ?)
  `);

  const createSession = db.transaction(() => {
    insertSession.run(id, participant, now, JSON.stringify(drawn.map(s => s.filename)));
    for (let i = 0; i < drawn.length; i++) {
      insertP1.run(id, i, drawn[i].filename, now);
      insertP2.run(id, i, drawn[i].filename, now);
    }
  });

  createSession();

  return NextResponse.json({ id, sounds: drawn });
}
