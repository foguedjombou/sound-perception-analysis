import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import { loadSounds } from '@/lib/sounds';
import { getExpert } from '@/lib/experts';

function esc(value: unknown): string {
  if (value === null || value === undefined) return '""';
  const s = String(value).replace(/\r\n|\r|\n/g, ' / ');
  return `"${s.replace(/"/g, '""')}"`;
}

function num(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get('admin_token')?.value;
  if (!verifyAdminCookie(token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const soundMetas = loadSounds();
  const metaMap = new Map(soundMetas.map(s => [s.filename, s]));

  const result = await query(`
    SELECT
      s.id AS session_id,
      s.participant, s.started_at, s.completed_at,
      s.expert_id,
      s.sexe, s.experience_lauze, s.echantillons,
      s.casque, s.modele_casque, s.volume_ecoute, s.environnement_sonore,
      sr.sound_idx, sr.filename, sr.play_count,
      sr.qualite_globale, sr.qualite_pierre, sr.confiance_p1,
      sr.mots, sr.autres_mots, sr.association, sr.indices_jugement,
      sr.brillance, sr.clarte, sr.purete, sr.hauteur, sr.intensite,
      sr.duree_resonance, sr.son_metallique, sr.stabilite,
      sr.richesse_harmonique, sr.regularite, sr.nettete_attaque,
      sr.sensation_vibration,
      sr.fissure, sr.alteration, sr.heterogeneite, sr.texture,
      sr.fragilite, sr.adaptation_toiture,
      sr.certitude,
      sr.diagnostic, sr.commentaire_final,
      cr.meilleure, cr.moins_bonne, cr.classement
    FROM sessions s
    LEFT JOIN sound_responses sr ON sr.session_id = s.id
    LEFT JOIN comparison_responses cr ON cr.session_id = s.id
    ORDER BY s.started_at, sr.sound_idx
  `);

  const rows = result.rows as unknown as Record<string, unknown>[];

  const LABELS = ['A', 'B', 'C', 'D', 'E'];

  const header = [
    'session_id', 'participant', 'started_at', 'completed_at',
    'expert_id', 'expert_nom',
    'sexe', 'experience_lauze', 'echantillons', 'casque', 'modele_casque',
    'volume_ecoute', 'environnement_sonore',
    'son_label', 'filename', 'lauze', 'experience',
    'play_count',
    'qualite_globale', 'qualite_pierre', 'confiance_p1',
    'mots', 'autres_mots', 'association', 'indices_jugement',
    'brillance', 'clarte', 'purete', 'hauteur', 'intensite',
    'duree_resonance', 'son_metallique', 'stabilite',
    'richesse_harmonique', 'regularite', 'nettete_attaque', 'sensation_vibration',
    'fissure', 'alteration', 'heterogeneite', 'texture', 'fragilite', 'adaptation_toiture',
    'certitude',
    'diagnostic', 'commentaire_final',
    'comp_meilleure', 'comp_moins_bonne', 'comp_classement',
  ].join(',');

  const lines = rows.map(r => {
    const meta = metaMap.get(r.filename as string);
    const idx = r.sound_idx as number;
    return [
      esc(r.session_id),
      esc(r.participant),
      esc(r.started_at),
      esc(r.completed_at),
      num(r.expert_id),
      esc(getExpert(r.expert_id as number)?.name ?? ''),
      esc(r.sexe),
      esc(r.experience_lauze),
      esc(r.echantillons),
      esc(r.casque),
      esc(r.modele_casque),
      esc(r.volume_ecoute),
      esc(r.environnement_sonore),
      esc(LABELS[idx] ?? idx),
      esc(r.filename),
      num(meta?.lauze),
      num(meta?.experience),
      num(r.play_count),
      num(r.qualite_globale),
      num(r.qualite_pierre),
      num(r.confiance_p1),
      esc(r.mots),
      esc(r.autres_mots),
      esc(r.association),
      esc(r.indices_jugement),
      num(r.brillance),
      num(r.clarte),
      num(r.purete),
      num(r.hauteur),
      num(r.intensite),
      num(r.duree_resonance),
      num(r.son_metallique),
      num(r.stabilite),
      num(r.richesse_harmonique),
      num(r.regularite),
      num(r.nettete_attaque),
      num(r.sensation_vibration),
      num(r.fissure),
      num(r.alteration),
      num(r.heterogeneite),
      num(r.texture),
      num(r.fragilite),
      num(r.adaptation_toiture),
      num(r.certitude),
      esc(r.diagnostic),
      esc(r.commentaire_final),
      esc(r.meilleure),
      esc(r.moins_bonne),
      esc(r.classement),
    ].join(',');
  });

  const csv = '﻿' + [header, ...lines].join('\r\n');
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="lauze_export_${date}.csv"`,
    },
  });
}
