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
    sound_ids TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS phase1_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL REFERENCES sessions(id),
    sound_idx INTEGER NOT NULL,
    filename TEXT NOT NULL,
    play_count INTEGER NOT NULL DEFAULT 0,
    free_words TEXT,
    free_definitions TEXT,
    saved_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS phase2_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL REFERENCES sessions(id),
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
    comment TEXT,
    saved_at TEXT
  )`,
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
