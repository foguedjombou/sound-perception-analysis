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
    experience_lauze_autre TEXT,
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
    forme_lauze TEXT, forme_lauze_autre TEXT,
    epaisseur TEXT,
    nature_geologique TEXT, nature_geologique_autre TEXT,
    indices_forme TEXT,
    diagnostic TEXT,
    commentaire_final TEXT,
    son_sonie INTEGER, son_hauteur INTEGER, son_rugosite INTEGER,
    son_force_fluctuation INTEGER, son_acuite INTEGER, son_tonalite INTEGER,
    son_asperite INTEGER, son_brillance INTEGER,
    son_sonie_t INTEGER NOT NULL DEFAULT 0, son_hauteur_t INTEGER NOT NULL DEFAULT 0,
    son_rugosite_t INTEGER NOT NULL DEFAULT 0, son_force_fluctuation_t INTEGER NOT NULL DEFAULT 0,
    son_acuite_t INTEGER NOT NULL DEFAULT 0, son_tonalite_t INTEGER NOT NULL DEFAULT 0,
    son_asperite_t INTEGER NOT NULL DEFAULT 0, son_brillance_t INTEGER NOT NULL DEFAULT 0,
    lauze_qualite INTEGER, lauze_saine INTEGER, lauze_coherence INTEGER,
    lauze_homogeneite INTEGER, lauze_confiance INTEGER,
    lauze_qualite_t INTEGER NOT NULL DEFAULT 0, lauze_saine_t INTEGER NOT NULL DEFAULT 0,
    lauze_coherence_t INTEGER NOT NULL DEFAULT 0, lauze_homogeneite_t INTEGER NOT NULL DEFAULT 0,
    lauze_confiance_t INTEGER NOT NULL DEFAULT 0,
    lauze_son_representatif TEXT,
    ens_description TEXT, ens_ressemblance TEXT, ens_sort_du_lot TEXT,
    ens_association TEXT, ens_indices TEXT, ens_mots_zones TEXT,
    var_sonie INTEGER, var_hauteur INTEGER, var_rugosite INTEGER,
    var_force_fluctuation INTEGER, var_acuite INTEGER, var_tonalite INTEGER,
    var_asperite INTEGER, var_brillance INTEGER,
    var_sonie_t INTEGER NOT NULL DEFAULT 0, var_hauteur_t INTEGER NOT NULL DEFAULT 0,
    var_rugosite_t INTEGER NOT NULL DEFAULT 0, var_force_fluctuation_t INTEGER NOT NULL DEFAULT 0,
    var_acuite_t INTEGER NOT NULL DEFAULT 0, var_tonalite_t INTEGER NOT NULL DEFAULT 0,
    var_asperite_t INTEGER NOT NULL DEFAULT 0, var_brillance_t INTEGER NOT NULL DEFAULT 0,
    var_diff_max TEXT, var_diff_min TEXT, var_revelateur TEXT, var_pourquoi TEXT,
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
  'ALTER TABLE sessions ADD COLUMN experience_lauze_autre TEXT',
  'ALTER TABLE sessions ADD COLUMN echantillons TEXT',
  'ALTER TABLE sessions ADD COLUMN casque TEXT',
  'ALTER TABLE sessions ADD COLUMN modele_casque TEXT',
  'ALTER TABLE sessions ADD COLUMN volume_ecoute TEXT',
  'ALTER TABLE sessions ADD COLUMN environnement_sonore TEXT',
  'ALTER TABLE sessions ADD COLUMN expert_id INTEGER',
];

// Add new columns to sound_responses for existing DBs.
// Sliders 1-5 (each with a _t "touched" flag) and free-text columns introduced
// by the questionnaire rebuilt from the Word document.
const NEW_SLIDER_COLS = [
  'son_sonie', 'son_hauteur', 'son_rugosite', 'son_force_fluctuation',
  'son_acuite', 'son_tonalite', 'son_asperite', 'son_brillance',
  'lauze_qualite', 'lauze_saine', 'lauze_coherence', 'lauze_homogeneite', 'lauze_confiance',
  'var_sonie', 'var_hauteur', 'var_rugosite', 'var_force_fluctuation',
  'var_acuite', 'var_tonalite', 'var_asperite', 'var_brillance',
];
const NEW_TEXT_COLS = [
  'lauze_son_representatif',
  'ens_description', 'ens_ressemblance', 'ens_sort_du_lot',
  'ens_association', 'ens_indices', 'ens_mots_zones',
  'var_diff_max', 'var_diff_min', 'var_revelateur', 'var_pourquoi',
];
const SOUND_RESPONSE_MIGRATIONS = [
  'ALTER TABLE sound_responses ADD COLUMN forme_lauze TEXT',
  'ALTER TABLE sound_responses ADD COLUMN forme_lauze_autre TEXT',
  'ALTER TABLE sound_responses ADD COLUMN epaisseur TEXT',
  'ALTER TABLE sound_responses ADD COLUMN nature_geologique TEXT',
  'ALTER TABLE sound_responses ADD COLUMN nature_geologique_autre TEXT',
  'ALTER TABLE sound_responses ADD COLUMN indices_forme TEXT',
  ...NEW_SLIDER_COLS.flatMap(c => [
    `ALTER TABLE sound_responses ADD COLUMN ${c} INTEGER`,
    `ALTER TABLE sound_responses ADD COLUMN ${c}_t INTEGER NOT NULL DEFAULT 0`,
  ]),
  ...NEW_TEXT_COLS.map(c => `ALTER TABLE sound_responses ADD COLUMN ${c} TEXT`),
];

const g = globalThis as unknown as { _lauze_db?: Client; _lauze_ready?: Promise<void> };

function getClient(): Client {
  if (!g._lauze_db) {
    const remoteUrl = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;

    if (remoteUrl) {
      if (!authToken) {
        throw new Error('TURSO_AUTH_TOKEN is missing');
      }

      // Production : connexion à la base Turso
      g._lauze_db = createClient({
        url: remoteUrl,
        authToken,
      });
    } else {
      // Développement local : SQLite sur l'ordinateur
      const dataDir =
        process.env.DATA_DIR || path.join(process.cwd(), 'data');

      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      const dbPath = path.resolve(dataDir, 'lauze.db');
      const url = pathToFileURL(dbPath).href;

      g._lauze_db = createClient({ url });
    }

    const client = g._lauze_db;
    const isRemote = Boolean(remoteUrl);

    g._lauze_ready = (async () => {
      for (const sql of SCHEMA) {
        // WAL est réservé à la base SQLite locale
        if (isRemote && sql === 'PRAGMA journal_mode=WAL') {
          continue;
        }
        await client.execute(sql);
      }

      for (const sql of SESSION_MIGRATIONS) {
        try {
          await client.execute(sql);
        } catch {
          // Colonne déjà existante
        }
      }

      for (const sql of SOUND_RESPONSE_MIGRATIONS) {
        try {
          await client.execute(sql);
        } catch {
          // Colonne déjà existante
        }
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
