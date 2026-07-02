import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; idx: string }> }
) {
  const { id, idx: idxStr } = await params;
  const soundIdx = parseInt(idxStr, 10);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b: any = await req.json().catch(() => ({}));

  const existing = (await query(
    'SELECT id FROM sound_responses WHERE session_id = ? AND sound_idx = ?',
    [id, soundIdx]
  )).rows[0];

  if (!existing) {
    return NextResponse.json({ error: 'Son introuvable' }, { status: 404 });
  }

  await query(
    `UPDATE sound_responses SET
      play_count = ?,
      qualite_globale = ?, qualite_pierre = ?, confiance_p1 = ?,
      qualite_globale_t = ?, qualite_pierre_t = ?, confiance_p1_t = ?,
      mots = ?, autres_mots = ?, association = ?, indices_jugement = ?,
      brillance = ?, clarte = ?, purete = ?, hauteur = ?,
      intensite = ?, duree_resonance = ?, son_metallique = ?,
      stabilite = ?, richesse_harmonique = ?, regularite = ?,
      nettete_attaque = ?, sensation_vibration = ?,
      brillance_t = ?, clarte_t = ?, purete_t = ?, hauteur_t = ?,
      intensite_t = ?, duree_resonance_t = ?, son_metallique_t = ?,
      stabilite_t = ?, richesse_harmonique_t = ?, regularite_t = ?,
      nettete_attaque_t = ?, sensation_vibration_t = ?,
      fissure = ?, alteration = ?, heterogeneite = ?, texture = ?,
      fragilite = ?, adaptation_toiture = ?,
      fissure_t = ?, alteration_t = ?, heterogeneite_t = ?,
      texture_t = ?, fragilite_t = ?, adaptation_toiture_t = ?,
      certitude = ?, certitude_t = ?,
      diagnostic = ?, commentaire_final = ?,
      saved_at = ?
    WHERE session_id = ? AND sound_idx = ?`,
    [
      b.play_count ?? 0,
      b.qualite_globale ?? null, b.qualite_pierre ?? null, b.confiance_p1 ?? null,
      b.qualite_globale_t ?? 0, b.qualite_pierre_t ?? 0, b.confiance_p1_t ?? 0,
      b.mots ?? null, b.autres_mots ?? null, b.association ?? null, b.indices_jugement ?? null,
      b.brillance ?? null, b.clarte ?? null, b.purete ?? null, b.hauteur ?? null,
      b.intensite ?? null, b.duree_resonance ?? null, b.son_metallique ?? null,
      b.stabilite ?? null, b.richesse_harmonique ?? null, b.regularite ?? null,
      b.nettete_attaque ?? null, b.sensation_vibration ?? null,
      b.brillance_t ?? 0, b.clarte_t ?? 0, b.purete_t ?? 0, b.hauteur_t ?? 0,
      b.intensite_t ?? 0, b.duree_resonance_t ?? 0, b.son_metallique_t ?? 0,
      b.stabilite_t ?? 0, b.richesse_harmonique_t ?? 0, b.regularite_t ?? 0,
      b.nettete_attaque_t ?? 0, b.sensation_vibration_t ?? 0,
      b.fissure ?? null, b.alteration ?? null, b.heterogeneite ?? null, b.texture ?? null,
      b.fragilite ?? null, b.adaptation_toiture ?? null,
      b.fissure_t ?? 0, b.alteration_t ?? 0, b.heterogeneite_t ?? 0,
      b.texture_t ?? 0, b.fragilite_t ?? 0, b.adaptation_toiture_t ?? 0,
      b.certitude ?? null, b.certitude_t ?? 0,
      b.diagnostic ?? null, b.commentaire_final ?? null,
      new Date().toISOString(),
      id, soundIdx,
    ]
  );

  return NextResponse.json({ ok: true });
}
