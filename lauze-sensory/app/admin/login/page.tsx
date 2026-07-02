'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const login = async () => {
    setLoading(true);
    setError('');
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      router.push('/admin');
      router.refresh();
    } else {
      const d = await res.json();
      setError(d.error || 'Erreur');
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <h1>Administration</h1>
      <div style={{ maxWidth: 320, marginTop: '2rem' }}>
        <div className="field">
          <label htmlFor="pwd">Mot de passe</label>
          <input
            id="pwd"
            type="password"
            className="name-input"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && login()}
            autoFocus
          />
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="page-actions">
          <button className="btn" onClick={login} disabled={!password || loading}>
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </div>
      </div>
    </main>
  );
}
