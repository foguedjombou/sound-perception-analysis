'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import AudioPlayer from './AudioPlayer';
import SliderDescriptor from './SliderDescriptor';

const DESCRIPTORS = [
  { key: 'mat_cristallin', left: 'Mat', right: 'Cristallin' },
  { key: 'creux_plein', left: 'Creux', right: 'Plein' },
  { key: 'grave_aigu', left: 'Grave', right: 'Aigu' },
  { key: 'sourd_metallique', left: 'Sourd', right: 'Métallique' },
  { key: 'dense_leger', left: 'Dense', right: 'Léger' },
  { key: 'court_long', left: 'Très court', right: 'Très long' },
] as const;

type DescKey = typeof DESCRIPTORS[number]['key'];

interface SliderState {
  value: number;
  touched: boolean;
}

interface Props {
  sessionId: string;
  soundIdx: number;
  soundFilename: string;
  initialPlayCount: number;
  initialFreeWords: string;
  initialFreeDefinitions: string;
  initialSliders: Record<DescKey, SliderState>;
  initialComment: string;
}

export default function EvalForm({
  sessionId,
  soundIdx,
  soundFilename,
  initialPlayCount,
  initialFreeWords,
  initialFreeDefinitions,
  initialSliders,
  initialComment,
}: Props) {
  const router = useRouter();
  const [freeWords, setFreeWords] = useState(initialFreeWords);
  const [freeDefs, setFreeDefs] = useState(initialFreeDefinitions);
  const [sliders, setSliders] = useState<Record<DescKey, SliderState>>(initialSliders);
  const [comment, setComment] = useState(initialComment);
  const [saving, setSaving] = useState(false);
  const playCountRef = useRef(initialPlayCount);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const allTouched = DESCRIPTORS.every(d => sliders[d.key].touched);
  const canContinue = freeWords.trim().length > 0 && allTouched;

  const savePhase1 = useCallback(
    (fields: Record<string, unknown>) => {
      fetch(`/api/session/${sessionId}/phase1/${soundIdx}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      }).catch(console.error);
    },
    [sessionId, soundIdx]
  );

  const savePhase2 = useCallback(
    (fields: Record<string, unknown>) => {
      fetch(`/api/session/${sessionId}/phase2/${soundIdx}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      }).catch(console.error);
    },
    [sessionId, soundIdx]
  );

  const onWordsChange = (v: string) => {
    setFreeWords(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => savePhase1({ free_words: v }), 800);
  };

  const onDefsChange = (v: string) => {
    setFreeDefs(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => savePhase1({ free_definitions: v }), 800);
  };

  const onPlayCount = useCallback(
    (count: number) => {
      playCountRef.current = count;
      // Play counts are shared — we store them in both tables via each PATCH
      savePhase1({ play_count: count });
      savePhase2({ play_count: count });
    },
    [savePhase1, savePhase2]
  );

  const onSliderChange = (key: DescKey, v: number) => {
    setSliders(prev => {
      const updated = { ...prev, [key]: { value: v, touched: true } };
      savePhase2({ [key]: v, [`${key}_touched`]: true });
      return updated;
    });
  };

  const onCommentChange = (v: string) => {
    setComment(v);
    savePhase2({ comment: v });
  };

  const next = async () => {
    if (!canContinue) return;
    setSaving(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const p2payload: Record<string, unknown> = { comment };
    for (const d of DESCRIPTORS) {
      p2payload[d.key] = sliders[d.key].value;
      p2payload[`${d.key}_touched`] = sliders[d.key].touched;
    }

    await Promise.all([
      fetch(`/api/session/${sessionId}/phase1/${soundIdx}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ free_words: freeWords, free_definitions: freeDefs }),
      }),
      fetch(`/api/session/${sessionId}/phase2/${soundIdx}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p2payload),
      }),
    ]);

    if (soundIdx < 4) {
      router.push(`/session/${sessionId}/phase1/${soundIdx + 1}`);
    } else {
      await fetch(`/api/session/${sessionId}/complete`, { method: 'PATCH' });
      router.push(`/session/${sessionId}/done`);
    }
  };

  const total = 5;
  const progressPct = ((soundIdx + 1) / total) * 100;

  return (
    <div>
      <div className="progress-bar">
        <span className="progress-label">Son {soundIdx + 1} / {total}</span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <AudioPlayer
        src={`/sounds/${encodeURIComponent(soundFilename)}`}
        onPlayCountChange={onPlayCount}
        initialPlayCount={initialPlayCount}
      />

      <div className="field">
        <label htmlFor="free-words">Quels mots associez-vous à ce son ?</label>
        <textarea
          id="free-words"
          rows={3}
          value={freeWords}
          onChange={e => onWordsChange(e.target.value)}
          placeholder="Décrivez librement…"
        />
      </div>

      <div className="field">
        <label htmlFor="free-defs">
          Que voulez-vous dire par ces mots ?{' '}
          <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
        </label>
        <textarea
          id="free-defs"
          rows={2}
          value={freeDefs}
          onChange={e => onDefsChange(e.target.value)}
          placeholder="Précisions…"
        />
      </div>

      <hr className="divider" />

      <div className="descriptors-block">
        <div className="descriptors-header">
          <span></span>
          <span className="center-label">← 0 ——————— 5 ——————— 10 →</span>
          <span></span>
          <span></span>
        </div>
        {DESCRIPTORS.map(d => (
          <SliderDescriptor
            key={d.key}
            leftLabel={d.left}
            rightLabel={d.right}
            value={sliders[d.key].value}
            touched={sliders[d.key].touched}
            onChange={v => onSliderChange(d.key, v)}
          />
        ))}
      </div>

      {!allTouched && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginTop: '0.5rem' }}>
          Positionnez les 6 curseurs pour continuer.
        </p>
      )}

      <div className="field" style={{ marginTop: '1.5rem' }}>
        <label htmlFor="comment">
          Commentaire libre{' '}
          <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
        </label>
        <textarea
          id="comment"
          rows={2}
          value={comment}
          onChange={e => onCommentChange(e.target.value)}
          placeholder="Remarques éventuelles…"
        />
      </div>

      <div className="page-actions">
        <button className="btn" onClick={next} disabled={!canContinue || saving}>
          {saving
            ? 'Sauvegarde…'
            : soundIdx < 4
            ? 'Son suivant'
            : 'Terminer'}
        </button>
      </div>
    </div>
  );
}
