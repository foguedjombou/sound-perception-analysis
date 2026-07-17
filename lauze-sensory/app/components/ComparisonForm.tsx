'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AudioPlayer from './AudioPlayer';

interface Props {
  sessionId: string;
  labels: string[];
  sounds: string[];
  initialMeilleure: string | null;
  initialMoinsBonne: string | null;
}

export default function ComparisonForm({
  sessionId,
  labels,
  sounds,
  initialMeilleure,
  initialMoinsBonne,
}: Props) {
  const router = useRouter();
  const [meilleure, setMeilleure] = useState<string | null>(initialMeilleure);
  const [moinsBonne, setMoinsBonne] = useState<string | null>(initialMoinsBonne);
  const [saving, setSaving] = useState(false);

  const canFinish = !!meilleure && !!moinsBonne;

  const finish = async () => {
    if (!canFinish) return;
    setSaving(true);
    try {
      await fetch(`/api/session/${sessionId}/comparison`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meilleure, moins_bonne: moinsBonne }),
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
        <span className="progress-label">Comparaison entre les sons</span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: '100%' }} />
        </div>
      </div>

      <h2 style={{ marginBottom: '0.5rem' }}>Comparaison entre les sons</h2>
      <p style={{ fontSize: '0.9rem', color: 'var(--label)', marginBottom: '1.75rem', lineHeight: 1.6 }}>
        Ici, « meilleur » = le son évoquant la pierre de meilleure qualité
        (la plus saine, homogène et résistante) ; « pire » = l&apos;inverse.
      </p>

      {/* Réécoute des sons */}
      <div className="field">
        <label>Réécoutez les sons</label>
        <div className="sound-preview-grid">
          {sounds.map((filename, i) => (
            <AudioPlayer
              key={filename + i}
              src={`/sounds/${encodeURIComponent(filename)}`}
              onPlayCountChange={() => {}}
              label={`Son ${labels[i]}`}
            />
          ))}
        </div>
      </div>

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

      {!canFinish && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginBottom: '1rem' }}>
          Sélectionnez la meilleure et la moins bonne pierre pour terminer.
        </p>
      )}

      <div className="page-actions">
        <button className="btn" onClick={finish} disabled={!canFinish || saving}>
          {saving ? 'Sauvegarde…' : 'Terminer l\'évaluation'}
        </button>
      </div>
    </div>
  );
}
