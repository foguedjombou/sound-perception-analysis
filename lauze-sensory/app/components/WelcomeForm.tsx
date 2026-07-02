'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function WelcomeForm() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const start = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participant: name.trim() }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Erreur serveur');
      }
      const { id } = await res.json();
      router.push(`/session/${id}/phase1/0`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue');
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="field" style={{ marginTop: '2rem' }}>
        <label htmlFor="name">Votre prénom</label>
        <input
          id="name"
          type="text"
          className="name-input"
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && name.trim() && !loading && start()}
          placeholder="Prénom"
          autoFocus
          autoComplete="off"
        />
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="page-actions">
        <button
          className="btn"
          onClick={start}
          disabled={!name.trim() || loading}
        >
          {loading ? 'Préparation…' : 'Commencer'}
        </button>
      </div>
    </div>
  );
}
