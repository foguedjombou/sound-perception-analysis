import fs from 'fs';
import path from 'path';

export interface SoundMeta {
  filename: string;
  lauze: number;
  experience: number;
  take: number;
  idx: number;
}

// Matches: son_isole_lauze{N}_expe{X}-{Y}_{idx}.wav (case-insensitive, _ or space separators)
// Does NOT match " - Copie" or "(20dB)" variants — those are logged as warnings.
const PATTERN =
  /^son[_\s]isole[_\s]lauze(\d+)[_\s]expe(\d+)[_-](\d+)[_\s](\d+)\.wav$/i;

const soundsDir = path.join(process.cwd(), 'public', 'sounds');

export function loadSounds(): SoundMeta[] {
  if (!fs.existsSync(soundsDir)) return [];

  const files = fs.readdirSync(soundsDir).filter(f => /\.wav$/i.test(f));
  const sounds: SoundMeta[] = [];

  for (const file of files) {
    const match = PATTERN.exec(file);
    if (!match) {
      console.warn(`[sounds] fichier ignoré (pattern non reconnu): ${file}`);
      continue;
    }
    sounds.push({
      filename: file,
      lauze: parseInt(match[1], 10),
      experience: parseInt(match[2], 10),
      take: parseInt(match[3], 10),
      idx: parseInt(match[4], 10),
    });
  }

  return sounds.sort((a, b) => a.lauze - b.lauze || a.idx - b.idx);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function drawStratified(pool: SoundMeta[]): SoundMeta[] {
  const byLauze = new Map<number, SoundMeta[]>();
  for (const s of pool) {
    if (!byLauze.has(s.lauze)) byLauze.set(s.lauze, []);
    byLauze.get(s.lauze)!.push(s);
  }

  const lauzeKeys = shuffle(Array.from(byLauze.keys()));
  const selected: SoundMeta[] = [];

  for (const key of lauzeKeys.slice(0, 5)) {
    const group = byLauze.get(key)!;
    selected.push(group[Math.floor(Math.random() * group.length)]);
  }

  // Fallback if fewer than 5 lauzes available
  if (selected.length < 5) {
    const used = new Set(selected.map(s => s.filename));
    const remaining = shuffle(pool.filter(s => !used.has(s.filename)));
    for (const s of remaining) {
      if (selected.length >= 5) break;
      selected.push(s);
    }
  }

  return selected;
}

export function drawForExpert(pool: SoundMeta[], lauzes: number[]): SoundMeta[] {
  const byLauze = new Map<number, SoundMeta[]>();
  for (const s of pool) {
    if (!byLauze.has(s.lauze)) byLauze.set(s.lauze, []);
    byLauze.get(s.lauze)!.push(s);
  }

  const selected: SoundMeta[] = [];
  for (const lauze of lauzes) {
    const group = byLauze.get(lauze);
    if (group && group.length > 0) {
      selected.push(group[Math.floor(Math.random() * group.length)]);
    }
  }

  // Fallback: fill to 3 if a lauze was missing
  if (selected.length < lauzes.length) {
    const used = new Set(selected.map(s => s.filename));
    const remaining = shuffle(pool.filter(s => !used.has(s.filename)));
    for (const s of remaining) {
      if (selected.length >= lauzes.length) break;
      selected.push(s);
    }
  }

  return selected;
}
