'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Props {
  sessionId: string;
  labels: string[];
  initialMeilleure: string | null;
  initialMoinsBonne: string | null;
  initialClassement: string[];
}

export default function ComparisonForm({
  sessionId,
  labels,
  initialMeilleure,
  initialMoinsBonne,
  initialClassement,
}: Props) {
  const router = useRouter();
  const [meilleure, setMeilleure] = useState<string | null>(initialMeilleure);
  const [moinsBonne, setMoinsBonne] = useState<string | null>(initialMoinsBonne);
  const [classement, setClassement] = useState<string[]>(initialClassement);
  const [saving, setSaving] = useState(false);

  const moveUp = (idx: number) => {
    if (idx === 0) return;
    setClassement(prev => {
      const next = [...prev];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return next;
    });
  };

  const moveDown = (idx: number) => {
    if (idx === classement.length - 1) return;
    setClassement(prev => {
      const next = [...prev];
      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
      return next;
    });
  };

  const canFinish = !!meilleure && !!moinsBonne;

  const finish = async () => {
    if (!canFinish) return;
    setSaving(true);
    try {
      await fetch(`/api/session/${sessionId}/comparison`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          meilleure,
          moins_bonne: moinsBonne,
          classement: JSON.stringify(classement),
        }),
      });
      await fetch(`/api/session/${sessionId}/complete`, { method: 'PATCH' });
      router.push(`/session/${sessionId}/done`);
    } catch {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="progress-bar">
        <span className="progress-label">Partie 7 — Comparaison</span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: '100%' }} />
        </div>
      </div>

      <h2 style={{ marginBottom: '0.5rem' }}>Partie 7 – Comparaison entre les sons</h2>
      <p style={{ fontSize: '0.9rem', color: 'var(--label)', marginBottom: '1.75rem', lineHeight: 1.6 }}>
        Ici, « meilleur » = le son qui évoque selon vous la pierre de meilleure qualité
        (la plus saine, homogène et résistante) ; « pire » = l'inverse.
      </p>

      {/* Meilleure */}
      <div className="field">
        <label>Le son évoquant la <strong>meilleure</strong> pierre</label>
        <div className="radio-group">
          {labels.map(l => (
            <button
              key={l}
              type="button"
              className={`radio-option${meilleure === l ? ' selected' : ''}`}
              onClick={() => setMeilleure(l)}
            >
              Son {l}
            </button>
          ))}
        </div>
      </div>

      {/* Moins bonne */}
      <div className="field">
        <label>Le son évoquant la <strong>moins bonne</strong> pierre</label>
        <div className="radio-group">
          {labels.map(l => (
            <button
              key={l}
              type="button"
              className={`radio-option${moinsBonne === l ? ' selected' : ''}`}
              onClick={() => setMoinsBonne(l)}
            >
              Son {l}
            </button>
          ))}
        </div>
      </div>

      {/* Classement */}
      <div className="field" style={{ marginTop: '1.5rem' }}>
        <label>
          Classez les sons, de la <strong>meilleure</strong> pierre évoquée à
          la <strong>moins bonne</strong>
        </label>
        <div className="ranking-list">
          {classement.map((label, idx) => (
            <div key={label} className="ranking-item">
              <span className="ranking-pos">{idx + 1}</span>
              <span className="ranking-label">Son {label}</span>
              <div className="ranking-btns">
                <button
                  type="button"
                  onClick={() => moveUp(idx)}
                  disabled={idx === 0}
                  aria-label="Monter"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() => moveDown(idx)}
                  disabled={idx === classement.length - 1}
                  aria-label="Descendre"
                >
                  ▼
                </button>
              </div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: '0.78rem', color: 'var(--label)', marginTop: '0.5rem' }}>
          Rang 1 = meilleure pierre, rang {labels.length} = moins bonne.
        </p>
      </div>

      {!canFinish && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginBottom: '1rem' }}>
          Sélectionnez la meilleure et la moins bonne pierre pour terminer.
        </p>
      )}

      <div className="page-actions">
        <button
          className="btn"
          onClick={finish}
          disabled={!canFinish || saving}
        >
          {saving ? 'Sauvegarde…' : 'Terminer l\'évaluation'}
        </button>
      </div>
    </div>
  );
}
