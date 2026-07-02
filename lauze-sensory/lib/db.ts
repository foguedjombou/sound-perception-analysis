import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dataDir = process.env.DATA_DIR
  ? process.env.DATA_DIR
  : path.join(process.cwd(), 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'lauze.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    participant TEXT NOT NULL,
    started_at TEXT NOT NULL,
    completed_at TEXT,
    sound_ids TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS phase1_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL REFERENCES sessions(id),
    sound_idx INTEGER NOT NULL,
    filename TEXT NOT NULL,
    play_count INTEGER NOT NULL DEFAULT 0,
    free_words TEXT,
    free_definitions TEXT,
    saved_at TEXT
  );

  CREATE TABLE IF NOT EXISTS phase2_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL REFERENCES sessions(id),
    sound_idx INTEGER NOT NULL,
    filename TEXT NOT NULL,
    play_count INTEGER NOT NULL DEFAULT 0,
    mat_cristallin REAL,
    creux_plein REAL,
    grave_aigu REAL,
    sourd_metallique REAL,
    dense_leger REAL,
    court_long REAL,
    mat_cristallin_touched INTEGER NOT NULL DEFAULT 0,
    creux_plein_touched INTEGER NOT NULL DEFAULT 0,
    grave_aigu_touched INTEGER NOT NULL DEFAULT 0,
    sourd_metallique_touched INTEGER NOT NULL DEFAULT 0,
    dense_leger_touched INTEGER NOT NULL DEFAULT 0,
    court_long_touched INTEGER NOT NULL DEFAULT 0,
    comment TEXT,
    saved_at TEXT
  );
`);

export default db;
