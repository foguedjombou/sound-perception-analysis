import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import EvalForm from '@/app/components/EvalForm';

export default async function Phase1Page({
  params,
}: {
  params: Promise<{ id: string; idx: string }>;
}) {
  const { id, idx: idxStr } = await params;
  const soundIdx = parseInt(idxStr, 10);
  if (isNaN(soundIdx) || soundIdx < 0) notFound();

  const sessionRow = await query('SELECT sound_ids FROM sessions WHERE id = ?', [id]);
  const sessionData = sessionRow.rows[0] as unknown as { sound_ids: string } | undefined;
  if (!sessionData) notFound();
  const soundIds: string[] = JSON.parse(sessionData.sound_ids as string);
  const total = soundIds.length;
  if (soundIdx >= total) notFound();

  const result = await query(
    `SELECT filename, play_count,
       qualite_globale, qualite_pierre, confiance_p1,
       qualite_globale_t, qualite_pierre_t, confiance_p1_t,
       mots, autres_mots, association, indices_jugement,
       brillance, clarte, purete, hauteur, intensite,
       duree_resonance, son_metallique, stabilite, richesse_harmonique,
       regularite, nettete_attaque, sensation_vibration,
       brillance_t, clarte_t, purete_t, hauteur_t, intensite_t,
       duree_resonance_t, son_metallique_t, stabilite_t, richesse_harmonique_t,
       regularite_t, nettete_attaque_t, sensation_vibration_t,
       fissure, alteration, heterogeneite, texture, fragilite, adaptation_toiture,
       fissure_t, alteration_t, heterogeneite_t, texture_t, fragilite_t, adaptation_toiture_t,
       certitude, certitude_t,
       diagnostic, commentaire_final
     FROM sound_responses WHERE session_id = ? AND sound_idx = ?`,
    [id, soundIdx]
  );

  const row = result.rows[0] as unknown as Record<string, unknown> | undefined;
  if (!row) notFound();

  const n = (k: string, def = 3): number => {
    const v = row[k];
    return (typeof v === 'number' && !isNaN(v)) ? v : def;
  };
  const b = (k: string): boolean => row[k] === 1;
  const s = (k: string): string => (typeof row[k] === 'string' ? row[k] as string : '');

  const initial = {
    play_count: n('play_count', 0),
    filename: s('filename'),
    p1: {
      qualite_globale: { value: n('qualite_globale'), touched: b('qualite_globale_t') },
      qualite_pierre: { value: n('qualite_pierre'), touched: b('qualite_pierre_t') },
      confiance_p1: { value: n('confiance_p1'), touched: b('confiance_p1_t') },
    },
    mots: row.mots ? (JSON.parse(row.mots as string) as string[]) : [],
    autres_mots: s('autres_mots'),
    association: s('association'),
    indices_jugement: s('indices_jugement'),
    p3: {
      brillance: { value: n('brillance'), touched: b('brillance_t') },
      clarte: { value: n('clarte'), touched: b('clarte_t') },
      purete: { value: n('purete'), touched: b('purete_t') },
      hauteur: { value: n('hauteur'), touched: b('hauteur_t') },
      intensite: { value: n('intensite'), touched: b('intensite_t') },
      duree_resonance: { value: n('duree_resonance'), touched: b('duree_resonance_t') },
      son_metallique: { value: n('son_metallique'), touched: b('son_metallique_t') },
      stabilite: { value: n('stabilite'), touched: b('stabilite_t') },
      richesse_harmonique: { value: n('richesse_harmonique'), touched: b('richesse_harmonique_t') },
      regularite: { value: n('regularite'), touched: b('regularite_t') },
      nettete_attaque: { value: n('nettete_attaque'), touched: b('nettete_attaque_t') },
      sensation_vibration: { value: n('sensation_vibration'), touched: b('sensation_vibration_t') },
    },
    p4: {
      fissure: { value: n('fissure'), touched: b('fissure_t') },
      alteration: { value: n('alteration'), touched: b('alteration_t') },
      heterogeneite: { value: n('heterogeneite'), touched: b('heterogeneite_t') },
      texture: { value: n('texture'), touched: b('texture_t') },
      fragilite: { value: n('fragilite'), touched: b('fragilite_t') },
      adaptation_toiture: { value: n('adaptation_toiture'), touched: b('adaptation_toiture_t') },
    },
    certitude: { value: n('certitude'), touched: b('certitude_t') },
    diagnostic: row.diagnostic ? (JSON.parse(row.diagnostic as string) as string[]) : [],
    commentaire_final: s('commentaire_final'),
  };

  return (
    <main className="container">
      <EvalForm sessionId={id} soundIdx={soundIdx} total={total} initial={initial} />
    </main>
  );
}
