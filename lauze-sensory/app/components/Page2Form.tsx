'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import AudioPlayer, { type AudioPlayerHandle } from './AudioPlayer';
import SliderDescriptor from './SliderDescriptor';
import { SON_SLIDER_KEYS, SON_TEXT_KEYS, PAGE2_SOUND_COUNT } from '@/lib/questionnaire';

// ── Définition des questions (Page 2 du document Word) ───────────────────────

const WORDS = [
  'clair', 'sourd', 'métallique', 'plein', 'sec',
  'vibrant', 'terne', 'franc', 'cristallin', 'mat',
] as const;

// Page 2 – Partie 2
const QUALITE_SON = {
  key: 'qualite_globale', label: 'Qualité globale du son',
  left: 'Très mauvais', right: 'Excellent',
} as const;

// Page 2 – Partie 3 : descripteurs psychoacoustiques du son
const SON_PSY = [
  { key: 'son_sonie', label: 'Sonie', desc: 'Intensité perçue.', left: 'Très faible', right: 'Très forte' },
  { key: 'son_hauteur', label: 'Hauteur', desc: 'Grave vers aigu.', left: 'Très grave', right: 'Très aigu' },
  { key: 'son_rugosite', label: 'Rugosité', desc: 'Fluctuations rapides.', left: 'Très lisse', right: 'Très rugueux' },
  { key: 'son_force_fluctuation', label: 'Force de fluctuation', desc: 'Variations lentes.', left: 'Aucune fluctuation', right: 'Fortes fluctuations' },
  { key: 'son_acuite', label: 'Acuité', desc: 'Son plus ou moins aigu.', left: 'Faible acuité', right: 'Forte acuité' },
  { key: 'son_tonalite', label: 'Tonalité', desc: 'Présence d\'une composante tonale.', left: 'Non tonal (bruité)', right: 'Très tonal' },
  { key: 'son_brillance', label: 'Brillance', desc: 'Présence de sons aigus qui donnent de l\'éclat ; un son mat semble éteint.', left: 'Très mat', right: 'Très brillant' },
] as const;

const SCALE_LEGEND = '← 1 ——— 3 ——— 5 →';

// ── Types ────────────────────────────────────────────────────────────────────

type SliderState = { value: number; touched: boolean };

interface Initial {
  play_count: number;
  filename: string;
  sliders: Record<string, SliderState>;
  texts: Record<string, string>;
  mots: string[];
}

interface Props {
  sessionId: string;
  soundIdx: number;
  total: number;
  initial: Initial;
}

// ── Composant ────────────────────────────────────────────────────────────────

export default function Page2Form({ sessionId, soundIdx, total, initial }: Props) {
  const router = useRouter();
  const audioRef = useRef<AudioPlayerHandle>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playCountRef = useRef(initial.play_count);

  const [sliders, setSliders] = useState<Record<string, SliderState>>(initial.sliders);
  const [texts, setTexts] = useState<Record<string, string>>(initial.texts);
  const [mots, setMots] = useState<string[]>(initial.mots);
  const [saving, setSaving] = useState(false);

  // Refs pour capturer l'état le plus récent lors des sauvegardes différées.
  const slidersRef = useRef(sliders); slidersRef.current = sliders;
  const textsRef = useRef(texts); textsRef.current = texts;
  const motsRef = useRef(mots); motsRef.current = mots;

  const buildPayload = useCallback(() => {
    const payload: Record<string, unknown> = {
      play_count: playCountRef.current,
      mots: JSON.stringify(motsRef.current),
    };
    for (const k of SON_SLIDER_KEYS) {
      const s = slidersRef.current[k];
      payload[k] = s.value;
      payload[`${k}_t`] = s.touched ? 1 : 0;
    }
    for (const k of SON_TEXT_KEYS) {
      payload[k] = textsRef.current[k] ?? '';
    }
    return payload;
  }, []);

  const doSave = useCallback(() => {
    fetch(`/api/session/${sessionId}/sound/${soundIdx}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload()),
    }).catch(console.error);
  }, [sessionId, soundIdx, buildPayload]);

  const scheduleSave = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(doSave, 500);
  }, [doSave]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const setSlider = (key: string, v: number) => {
    setSliders(prev => ({ ...prev, [key]: { value: v, touched: true } }));
    scheduleSave();
  };
  const setText = (key: string, v: string) => {
    setTexts(prev => ({ ...prev, [key]: v }));
    scheduleSave();
  };
  const toggleMot = (mot: string) => {
    setMots(prev => (prev.includes(mot) ? prev.filter(m => m !== mot) : [...prev, mot]));
    scheduleSave();
  };
  const onPlayCount = useCallback((count: number) => {
    playCountRef.current = count;
    scheduleSave();
  }, [scheduleSave]);

  // ── Validation ──────────────────────────────────────────────────────────────

  const allSlidersTouched = SON_SLIDER_KEYS.every(k => sliders[k]?.touched);
  const canContinue = allSlidersTouched;

  const touchedCount = SON_SLIDER_KEYS.filter(k => sliders[k]?.touched).length;

  // ── Navigation ──────────────────────────────────────────────────────────────

  const next = async () => {
    if (!canContinue) return;
    setSaving(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    await fetch(`/api/session/${sessionId}/sound/${soundIdx}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload()),
    });
    if (soundIdx < PAGE2_SOUND_COUNT - 1) {
      router.push(`/session/${sessionId}/phase2/${soundIdx + 1}`);
    } else {
      router.push(`/session/${sessionId}/transition`);
    }
  };

  const progressPct = ((soundIdx + 1) / total) * 100;
  const sonLabel = String(soundIdx + 1); // 1, 2, 3…

  const scaleHeader = (
    <div className="descriptors-header">
      <span></span>
      <span className="center-label">{SCALE_LEGEND}</span>
      <span></span>
      <span></span>
    </div>
  );

  return (
    <div>
      {/* Progression */}
      <div className="progress-bar">
        <span className="progress-label">Son {sonLabel} — {soundIdx + 1} / {total}</span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Audio */}
      <AudioPlayer
        ref={audioRef}
        src={`/sounds/${encodeURIComponent(initial.filename)}`}
        onPlayCountChange={onPlayCount}
        initialPlayCount={initial.play_count}
        label={`Son ${sonLabel}`}
        fixed
      />

      {/* Impression globale libre */}
      <div className="form-section-header">
        <h2>Impression globale libre</h2>
        <p className="section-sub">Tous les champs sont obligatoires.</p>
      </div>

      <div className="field">
        <label htmlFor="autres_mots">Comment définiriez-vous ce son avec vos mots ?</label>
        <textarea
          id="autres_mots"
          rows={2}
          value={texts.autres_mots ?? ''}
          onChange={e => setText('autres_mots', e.target.value)}
          placeholder="Mots supplémentaires…"
        />
      </div>

      {/* Qualification du son */}
      <div className="form-section-header">
        <h2>Qualification du son</h2>
        <p className="section-sub">Après avoir entendu le son, positionnez-vous de 1 à 5.</p>
      </div>

      <div className="descriptors-block">
        {scaleHeader}
        <SliderDescriptor
          label={QUALITE_SON.label}
          leftLabel={QUALITE_SON.left}
          rightLabel={QUALITE_SON.right}
          value={sliders[QUALITE_SON.key].value}
          touched={sliders[QUALITE_SON.key].touched}
          onChange={v => setSlider(QUALITE_SON.key, v)}
        />
      </div>

      <div className="field">
        <label>Cliquez sur les mots qui correspondent le mieux à ce son (plusieurs possibles)</label>
        <div className="checkbox-grid">
          {WORDS.map(mot => (
            <button
              key={mot}
              type="button"
              className={`checkbox-item${mots.includes(mot) ? ' checked' : ''}`}
              onClick={() => toggleMot(mot)}
            >
              {mot}
            </button>
          ))}
        </div>
      </div>

      {/* Descripteurs psychoacoustiques du son */}
      <div className="form-section-header">
        <h2>Descripteurs psychoacoustiques du son</h2>
        <p className="section-sub">
          Pour chaque caractéristique, une brève définition est donnée. Positionnez-vous de 1 à 5.
        </p>
      </div>

      <div className="descriptors-block">
        {SON_PSY.map(d => (
          <SliderDescriptor
            key={d.key}
            label={d.label}
            description={d.desc}
            leftLabel={d.left}
            rightLabel={d.right}
            value={sliders[d.key].value}
            touched={sliders[d.key].touched}
            onChange={v => setSlider(d.key, v)}
          />
        ))}
      </div>

      {/* ── Validation & navigation ─────────────────────────────────────────── */}
      {!canContinue && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginBottom: '0.5rem' }}>
          Curseurs renseignés : {touchedCount} / {SON_SLIDER_KEYS.length} — positionnez tous les curseurs pour continuer.
        </p>
      )}

      <div className="page-actions">
        <button className="btn" onClick={next} disabled={!canContinue || saving}>
          {saving ? 'Sauvegarde…' : 'Son suivant'}
        </button>
      </div>
    </div>
  );
}
