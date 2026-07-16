'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import AudioPlayer, { type AudioPlayerHandle } from './AudioPlayer';
import SliderDescriptor from './SliderDescriptor';
import { SLIDER_KEYS, TEXT_KEYS } from '@/lib/questionnaire';

// ── Constantes questionnaire ─────────────────────────────────────────────────

const WORDS = [
  'clair', 'sourd', 'métallique', 'cassé', 'plein', 'sec',
  'vibrant', 'terne', 'franc', 'fêlé', 'cristallin', 'mat',
] as const;

const SON_PSY = [
  { key: 'son_sonie',            label: 'Sonie',                desc: 'Intensité perçue.',                                                left: 'Très faible',       right: 'Très forte' },
  { key: 'son_hauteur',          label: 'Hauteur',              desc: 'Grave vers aigu.',                                                 left: 'Très grave',        right: 'Très aigu' },
  { key: 'son_rugosite',         label: 'Rugosité',             desc: 'Fluctuations rapides.',                                            left: 'Très lisse',        right: 'Très rugueux' },
  { key: 'son_force_fluctuation',label: 'Force de fluctuation', desc: 'Variations lentes.',                                              left: 'Aucune fluctuation',right: 'Fortes fluctuations' },
  { key: 'son_acuite',           label: 'Acuité',               desc: 'Son plus ou moins aigu.',                                          left: 'Faible acuité',     right: 'Forte acuité' },
  { key: 'son_tonalite',         label: 'Tonalité',             desc: "Présence d'une composante tonale.",                               left: 'Non tonal (bruité)',right: 'Très tonal' },
  { key: 'son_asperite',         label: 'Aspérité',             desc: 'Sensation de rugosité.',                                           left: 'Aucune aspérité',   right: 'Forte aspérité' },
  { key: 'son_brillance',        label: 'Brillance',            desc: "Présence de sons aigus qui donnent de l'éclat ; un son mat semble éteint.", left: 'Très mat', right: 'Très brillant' },
] as const;

const MULTI_REQUIRED = [
  'qualite_globale',
  'son_sonie', 'son_hauteur', 'son_rugosite', 'son_force_fluctuation',
  'son_acuite', 'son_tonalite', 'son_asperite', 'son_brillance',
] as const;

const SCALE_LEGEND = '← 1 ——— 3 ——— 5 →';

// ── Types ────────────────────────────────────────────────────────────────────

type SliderState = { value: number; touched: boolean };

interface SoundInitial {
  play_count: number;
  filename: string;
  sliders: Record<string, SliderState>;
  texts: Record<string, string>;
  mots: string[];
}

export interface SoundData {
  soundIdx: number;
  initial: SoundInitial;
}

interface SoundState {
  sliders: Record<string, SliderState>;
  texts: Record<string, string>;
  mots: string[];
  playCount: number;
}

interface Props {
  sessionId: string;
  sounds: SoundData[];
  phaseBStart: number;
  total: number;
}

// ── Utilitaires ───────────────────────────────────────────────────────────────

function buildPayload(state: SoundState): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    play_count: state.playCount,
    mots: JSON.stringify(state.mots),
    diagnostic: JSON.stringify([]),
    forme_lauze: '',
    epaisseur: '',
    nature_geologique: '',
  };
  for (const k of SLIDER_KEYS) {
    const sl = state.sliders[k];
    payload[k] = sl?.value ?? 3;
    payload[`${k}_t`] = sl?.touched ? 1 : 0;
  }
  for (const k of TEXT_KEYS) {
    payload[k] = state.texts[k] ?? '';
  }
  return payload;
}

function ReplayBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        fontSize: '0.75rem',
        padding: '0.2rem 0.6rem',
        border: '1px solid var(--border)',
        borderRadius: '4px',
        background: 'transparent',
        color: 'var(--label)',
        cursor: 'pointer',
        marginLeft: '0.75rem',
        verticalAlign: 'middle',
      }}
    >
      ▶ Réécouter
    </button>
  );
}

// ── Composant principal ──────────────────────────────────────────────────────

export default function MultiSoundForm({ sessionId, sounds, phaseBStart, total }: Props) {
  const router = useRouter();

  const [states, setStates] = useState<SoundState[]>(() =>
    sounds.map(s => ({
      sliders: s.initial.sliders,
      texts: s.initial.texts,
      mots: [...s.initial.mots],
      playCount: s.initial.play_count,
    }))
  );
  const statesRef = useRef(states);
  statesRef.current = states;

  const soundsRef = useRef(sounds);
  soundsRef.current = sounds;

  const audioRefsArr = useRef<(AudioPlayerHandle | null)[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saving, setSaving] = useState(false);

  const doSave = useCallback(async () => {
    const current = statesRef.current;
    const snd = soundsRef.current;
    await Promise.all(
      snd.map((s, i) =>
        fetch(`/api/session/${sessionId}/phase1/${s.soundIdx}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildPayload(current[i])),
        }).catch(console.error)
      )
    );
  }, [sessionId]);

  const scheduleSave = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(doSave, 800);
  }, [doSave]);

  const updateSlider = useCallback((pos: number, key: string, v: number) => {
    setStates(prev =>
      prev.map((s, i) =>
        i === pos
          ? { ...s, sliders: { ...s.sliders, [key]: { value: v, touched: true } } }
          : s
      )
    );
    scheduleSave();
  }, [scheduleSave]);

  const updateText = useCallback((pos: number, key: string, v: string) => {
    setStates(prev =>
      prev.map((s, i) => (i === pos ? { ...s, texts: { ...s.texts, [key]: v } } : s))
    );
    scheduleSave();
  }, [scheduleSave]);

  const toggleMot = useCallback((pos: number, mot: string) => {
    setStates(prev =>
      prev.map((s, i) =>
        i === pos
          ? {
              ...s,
              mots: s.mots.includes(mot)
                ? s.mots.filter(m => m !== mot)
                : [...s.mots, mot],
            }
          : s
      )
    );
    scheduleSave();
  }, [scheduleSave]);

  const updatePlayCount = useCallback((pos: number, count: number) => {
    setStates(prev =>
      prev.map((s, i) => (i === pos ? { ...s, playCount: count } : s))
    );
  }, []);

  // ── Validation ──────────────────────────────────────────────────────────────

  const touchedCounts = states.map(state =>
    MULTI_REQUIRED.filter(k => state.sliders[k]?.touched).length
  );
  const allValid = touchedCounts.every(c => c === MULTI_REQUIRED.length);

  const next = async () => {
    if (!allValid) return;
    setSaving(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    await doSave();
    router.push(`/session/${sessionId}/phase1/0`);
  };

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
      {/* Barre de progression */}
      <div className="progress-bar">
        <span className="progress-label">
          Phase A — Évaluation des {sounds.length} sons
        </span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: '15%' }} />
        </div>
      </div>

      {sounds.map((sound, pos) => {
        const label = `A${pos + 1}`;
        const state = states[pos];
        const isComplete = touchedCounts[pos] === MULTI_REQUIRED.length;
        const replay = () => audioRefsArr.current[pos]?.replay();

        return (
          <div key={sound.soundIdx} style={{ marginBottom: '3.5rem' }}>
            {/* En-tête son */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '0.75rem 1.25rem',
                marginBottom: '1.5rem',
              }}
            >
              <span style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                Son {label}
              </span>
              {isComplete && (
                <span style={{ fontSize: '0.78rem', color: '#22c55e' }}>
                  ✓ Complété
                </span>
              )}
              {!isComplete && (
                <span style={{ fontSize: '0.78rem', color: 'var(--label)' }}>
                  {touchedCounts[pos]} / {MULTI_REQUIRED.length} curseurs
                </span>
              )}
            </div>

            {/* Lecteur audio */}
            <AudioPlayer
              ref={el => { audioRefsArr.current[pos] = el; }}
              src={`/sounds/${encodeURIComponent(sound.initial.filename)}`}
              onPlayCountChange={count => updatePlayCount(pos, count)}
              initialPlayCount={sound.initial.play_count}
              label={`Son ${label}`}
            />

            {/* ── Impression globale libre ─────────────────────────────────── */}
            <div className="form-section-header">
              <h2>Impression globale libre <ReplayBtn onClick={replay} /></h2>
              <p className="section-sub">Tous les champs sont facultatifs.</p>
            </div>

            <div className="field">
              <label>Entourez les mots qui correspondent le mieux à ce son</label>
              <div className="checkbox-grid">
                {WORDS.map(mot => (
                  <button
                    key={mot}
                    type="button"
                    className={`checkbox-item${state.mots.includes(mot) ? ' checked' : ''}`}
                    onClick={() => toggleMot(pos, mot)}
                  >
                    {mot}
                  </button>
                ))}
              </div>
            </div>

            {(
              [
                { key: 'autres_mots',     label: 'Autres mots',                                                          placeholder: 'Mots supplémentaires…' },
                { key: 'association',     label: 'En un mot ou deux, à quoi ce son vous fait-il penser ?',              placeholder: 'Association libre…' },
                { key: 'indices_jugement',label: 'Quels indices vous ont permis de juger la qualité de la pierre ?',    placeholder: 'Indices perçus…' },
              ] as const
            ).map(q => (
              <div className="field" key={q.key}>
                <label htmlFor={`${pos}-${q.key}`}>{q.label}</label>
                <textarea
                  id={`${pos}-${q.key}`}
                  rows={2}
                  value={state.texts[q.key] ?? ''}
                  onChange={e => updateText(pos, q.key, e.target.value)}
                  placeholder={q.placeholder}
                />
              </div>
            ))}

            {/* ── Qualification du son ──────────────────────────────────────── */}
            <div className="form-section-header">
              <h2>Qualification du son <ReplayBtn onClick={replay} /></h2>
              <p className="section-sub">Positionnez-vous de 1 à 5.</p>
            </div>

            <div className="descriptors-block">
              {scaleHeader}
              <SliderDescriptor
                label="Qualité globale du son"
                leftLabel="Très mauvais"
                rightLabel="Excellent"
                value={state.sliders['qualite_globale']?.value ?? 3}
                touched={state.sliders['qualite_globale']?.touched ?? false}
                onChange={v => updateSlider(pos, 'qualite_globale', v)}
              />
            </div>

            {/* ── Descripteurs psychoacoustiques ────────────────────────────── */}
            <div className="form-section-header">
              <h2>Descripteurs psychoacoustiques du son <ReplayBtn onClick={replay} /></h2>
              <p className="section-sub">
                Pour chaque caractéristique, positionnez-vous de 1 à 5.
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
                  value={state.sliders[d.key]?.value ?? 3}
                  touched={state.sliders[d.key]?.touched ?? false}
                  onChange={v => updateSlider(pos, d.key, v)}
                />
              ))}
            </div>
          </div>
        );
      })}

      {/* Navigation */}
      {!allValid && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginBottom: '0.5rem' }}>
          Renseignez tous les curseurs pour les {sounds.length} sons pour continuer.
        </p>
      )}

      <div className="page-actions">
        <button className="btn" onClick={next} disabled={!allValid || saving}>
          {saving ? 'Sauvegarde…' : 'Continuer →'}
        </button>
      </div>
    </div>
  );
}
