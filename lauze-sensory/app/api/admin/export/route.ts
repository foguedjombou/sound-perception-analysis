import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import { loadSounds } from '@/lib/sounds';
import { getExpert } from '@/lib/experts';
import { SLIDER_KEYS, TEXT_KEYS, RADIO_KEYS } from '@/lib/questionnaire';

function esc(value: unknown): string {
  if (value === null || value === undefined) return '""';
  const s = String(value).replace(/\r\n|\r|\n/g, ' / ');
  return `"${s.replace(/"/g, '""')}"`;
}

function num(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

// Colonnes de sound_responses exportées (dans l'ordre du questionnaire).
const SOUND_COLS = [...SLIDER_KEYS, ...RADIO_KEYS, ...TEXT_KEYS, 'mots', 'diagnostic'];

export async function GET(req: NextRequest) {
  const token = req.cookies.get('admin_token')?.value;
  if (!verifyAdminCookie(token)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
  }

  const soundMetas = loadSounds();
  const metaMap = new Map(soundMetas.map(s => [s.filename, s]));

  const srSelect = SOUND_COLS.map(c => `sr.${c}`).join(', ');

  const result = await query(`
    SELECT
      s.id AS session_id,
      s.participant, s.started_at, s.completed_at,
      s.expert_id,
      s.sexe, s.experience_lauze, s.echantillons,
      s.casque, s.modele_casque, s.volume_ecoute, s.environnement_sonore,
      sr.sound_idx, sr.filename, sr.play_count,
      ${srSelect},
      cr.meilleure, cr.moins_bonne
    FROM sessions s
    LEFT JOIN sound_responses sr ON sr.session_id = s.id
    LEFT JOIN comparison_responses cr ON cr.session_id = s.id
    ORDER BY s.started_at, sr.sound_idx
  `);

  const rows = result.rows as unknown as Record<string, unknown>[];

  const header = [
    'session_id', 'participant', 'started_at', 'completed_at',
    'expert_id', 'expert_nom',
    'sexe', 'experience_lauze', 'echantillons', 'casque', 'modele_casque',
    'volume_ecoute', 'environnement_sonore',
    'son_num', 'filename', 'lauze', 'experience', 'play_count',
    ...SLIDER_KEYS,
    ...RADIO_KEYS,
    ...TEXT_KEYS,
    'mots', 'diagnostic',
    'comp_meilleure', 'comp_moins_bonne',
  ].join(',');

  const lines = rows.map(r => {
    const meta = metaMap.get(r.filename as string);
    const idx = r.sound_idx as number | null;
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
      esc(idx !== null && idx !== undefined ? idx + 1 : ''),
      esc(r.filename),
      num(meta?.lauze),
      num(meta?.experience),
      num(r.play_count),
      ...SLIDER_KEYS.map(k => num(r[k])),
      ...RADIO_KEYS.map(k => esc(r[k])),
      ...TEXT_KEYS.map(k => esc(r[k])),
      esc(r.mots),
      esc(r.diagnostic),
      esc(r.meilleure),
      esc(r.moins_bonne),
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
