import { createClient, type Client } from '@libsql/client';
import { pathToFileURL } from 'url';
import path from 'path';
import fs from 'fs';

type SqlArg = string | number | bigint | ArrayBuffer | null | boolean;

const SCHEMA: string[] = [
  'PRAGMA journal_mode=WAL',
  'PRAGMA foreign_keys=ON',
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    participant TEXT NOT NULL,
    started_at TEXT NOT NULL,
    completed_at TEXT,
    sound_ids TEXT NOT NULL,
    sexe TEXT,
    experience_lauze TEXT,
    echantillons TEXT,
    casque TEXT,
    modele_casque TEXT,
    volume_ecoute TEXT,
    environnement_sonore TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS sound_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL REFERENCES sessions(id),
    sound_idx INTEGER NOT NULL,
    filename TEXT NOT NULL,
    play_count INTEGER NOT NULL DEFAULT 0,
    qualite_globale INTEGER, qualite_pierre INTEGER, confiance_p1 INTEGER,
    qualite_globale_t INTEGER NOT NULL DEFAULT 0,
    qualite_pierre_t INTEGER NOT NULL DEFAULT 0,
    confiance_p1_t INTEGER NOT NULL DEFAULT 0,
    mots TEXT, autres_mots TEXT, association TEXT, indices_jugement TEXT,
    brillance INTEGER, clarte INTEGER, purete INTEGER, hauteur INTEGER,
    intensite INTEGER, duree_resonance INTEGER, son_metallique INTEGER,
    stabilite INTEGER, richesse_harmonique INTEGER, regularite INTEGER,
    nettete_attaque INTEGER, sensation_vibration INTEGER,
    brillance_t INTEGER NOT NULL DEFAULT 0,
    clarte_t INTEGER NOT NULL DEFAULT 0,
    purete_t INTEGER NOT NULL DEFAULT 0,
    hauteur_t INTEGER NOT NULL DEFAULT 0,
    intensite_t INTEGER NOT NULL DEFAULT 0,
    duree_resonance_t INTEGER NOT NULL DEFAULT 0,
    son_metallique_t INTEGER NOT NULL DEFAULT 0,
    stabilite_t INTEGER NOT NULL DEFAULT 0,
    richesse_harmonique_t INTEGER NOT NULL DEFAULT 0,
    regularite_t INTEGER NOT NULL DEFAULT 0,
    nettete_attaque_t INTEGER NOT NULL DEFAULT 0,
    sensation_vibration_t INTEGER NOT NULL DEFAULT 0,
    fissure INTEGER, alteration INTEGER, heterogeneite INTEGER,
    texture INTEGER, fragilite INTEGER, adaptation_toiture INTEGER,
    fissure_t INTEGER NOT NULL DEFAULT 0,
    alteration_t INTEGER NOT NULL DEFAULT 0,
    heterogeneite_t INTEGER NOT NULL DEFAULT 0,
    texture_t INTEGER NOT NULL DEFAULT 0,
    fragilite_t INTEGER NOT NULL DEFAULT 0,
    adaptation_toiture_t INTEGER NOT NULL DEFAULT 0,
    certitude INTEGER,
    certitude_t INTEGER NOT NULL DEFAULT 0,
    diagnostic TEXT,
    commentaire_final TEXT,
    saved_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS comparison_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL UNIQUE REFERENCES sessions(id),
    meilleure TEXT,
    moins_bonne TEXT,
    classement TEXT,
    saved_at TEXT
  )`,
  // Legacy tables kept for backward compat (no longer written to)
  `CREATE TABLE IF NOT EXISTS phase1_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    sound_idx INTEGER NOT NULL,
    filename TEXT NOT NULL,
    play_count INTEGER NOT NULL DEFAULT 0,
    free_words TEXT, free_definitions TEXT, saved_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS phase2_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    sound_idx INTEGER NOT NULL,
    filename TEXT NOT NULL,
    play_count INTEGER NOT NULL DEFAULT 0,
    mat_cristallin REAL, creux_plein REAL, grave_aigu REAL,
    sourd_metallique REAL, dense_leger REAL, court_long REAL,
    mat_cristallin_touched INTEGER NOT NULL DEFAULT 0,
    creux_plein_touched INTEGER NOT NULL DEFAULT 0,
    grave_aigu_touched INTEGER NOT NULL DEFAULT 0,
    sourd_metallique_touched INTEGER NOT NULL DEFAULT 0,
    dense_leger_touched INTEGER NOT NULL DEFAULT 0,
    court_long_touched INTEGER NOT NULL DEFAULT 0,
    comment TEXT, saved_at TEXT
  )`,
];

// Add new columns to sessions for existing DBs
const SESSION_MIGRATIONS = [
  'ALTER TABLE sessions ADD COLUMN sexe TEXT',
  'ALTER TABLE sessions ADD COLUMN experience_lauze TEXT',
  'ALTER TABLE sessions ADD COLUMN echantillons TEXT',
  'ALTER TABLE sessions ADD COLUMN casque TEXT',
  'ALTER TABLE sessions ADD COLUMN modele_casque TEXT',
  'ALTER TABLE sessions ADD COLUMN volume_ecoute TEXT',
  'ALTER TABLE sessions ADD COLUMN environnement_sonore TEXT',
  'ALTER TABLE sessions ADD COLUMN expert_id INTEGER',
];

const g = globalThis as unknown as { _lauze_db?: Client; _lauze_ready?: Promise<void> };

function getClient(): Client {
  if (!g._lauze_db) {
    const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    const dbPath = path.resolve(dataDir, 'lauze.db');
    const url = pathToFileURL(dbPath).href;
    g._lauze_db = createClient({ url });
    const client = g._lauze_db;
    g._lauze_ready = (async () => {
      for (const sql of SCHEMA) {
        await client.execute(sql);
      }
      for (const sql of SESSION_MIGRATIONS) {
        try { await client.execute(sql); } catch { /* column already exists */ }
      }
    })();
  }
  return g._lauze_db;
}

export async function query(sql: string, args: SqlArg[] = []) {
  const client = getClient();
  await g._lauze_ready;
  return client.execute({ sql, args });
}

export async function batch(stmts: Array<{ sql: string; args?: SqlArg[] }>) {
  const client = getClient();
  await g._lauze_ready;
  return client.batch(
    stmts.map(s => ({ sql: s.sql, args: s.args ?? [] })),
    'write'
  );
}
