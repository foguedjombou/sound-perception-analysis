import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import { loadSounds } from '@/lib/sounds';

function escapeField(value: unknown): string {
  if (value === null || value === undefined) return '""';
  const s = String(value).replace(/\r\n|\r|\n/g, ' / ');
  return `"${s.replace(/"/g, '""')}"`;
}

function numField(value: unknown): string {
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
      s.participant,
      s.started_at,
      s.completed_at,
      p1.filename,
      p1.sound_idx,
      p1.play_count AS play_count_phase1,
      p1.free_words,
      p1.free_definitions,
      p2.play_count AS play_count_phase2,
      p2.mat_cristallin, p2.creux_plein, p2.grave_aigu,
      p2.sourd_metallique, p2.dense_leger, p2.court_long,
      p2.mat_cristallin_touched, p2.creux_plein_touched, p2.grave_aigu_touched,
      p2.sourd_metallique_touched, p2.dense_leger_touched, p2.court_long_touched,
      p2.comment
    FROM sessions s
    JOIN phase1_responses p1 ON p1.session_id = s.id
    JOIN phase2_responses p2 ON p2.session_id = s.id AND p2.sound_idx = p1.sound_idx
    ORDER BY s.started_at, p1.sound_idx
  `);

  const rows = result.rows as unknown as Record<string, unknown>[];

  const header = [
    'session_id', 'participant', 'started_at', 'completed_at',
    'sound_id', 'filename', 'lauze', 'experience',
    'play_count_phase1', 'play_count_phase2',
    'free_words', 'free_definitions',
    'mat_cristallin', 'creux_plein', 'grave_aigu', 'sourd_metallique', 'dense_leger', 'court_long',
    'mat_cristallin_touched', 'creux_plein_touched', 'grave_aigu_touched',
    'sourd_metallique_touched', 'dense_leger_touched', 'court_long_touched',
    'comment',
  ].join(',');

  const lines = rows.map(r => {
    const meta = metaMap.get(r.filename as string);
    return [
      escapeField(r.session_id),
      escapeField(r.participant),
      escapeField(r.started_at),
      escapeField(r.completed_at),
      escapeField(`${r.session_id}_${r.sound_idx}`),
      escapeField(r.filename),
      numField(meta?.lauze),
      numField(meta?.experience),
      numField(r.play_count_phase1),
      numField(r.play_count_phase2),
      escapeField(r.free_words),
      escapeField(r.free_definitions),
      numField(r.mat_cristallin),
      numField(r.creux_plein),
      numField(r.grave_aigu),
      numField(r.sourd_metallique),
      numField(r.dense_leger),
      numField(r.court_long),
      numField(r.mat_cristallin_touched),
      numField(r.creux_plein_touched),
      numField(r.grave_aigu_touched),
      numField(r.sourd_metallique_touched),
      numField(r.dense_leger_touched),
      numField(r.court_long_touched),
      escapeField(r.comment),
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
