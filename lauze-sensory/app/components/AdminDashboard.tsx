'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Session {
  id: string;
  participant: string;
  expert_id: number | null;
  started_at: string;
  completed_at: string | null;
  sound_ids: string;
}

interface Totals {
  total_sessions: number;
  completed_sessions: number;
  total_plays: number | null;
}

interface Props {
  sessions: Session[];
  totals: Totals;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

function lauzes(soundIds: string) {
  try {
    const ids: string[] = JSON.parse(soundIds);
    const matches = ids.map(f => f.match(/lauze(\d+)/i)?.[1]).filter(Boolean);
    return Array.from(new Set(matches)).map(n => `L${n}`).join(', ');
  } catch {
    return '—';
  }
}

export default function AdminDashboard({ sessions: initialSessions, totals: initialTotals }: Props) {
  const router = useRouter();
  const [sessions, setSessions] = useState(initialSessions);
  const [totals, setTotals] = useState(initialTotals);
  const [busy, setBusy] = useState<string | null>(null); // session id or 'all'

  const refreshData = async () => {
    const res = await fetch('/api/admin/sessions');
    if (res.ok) {
      const d = await res.json();
      setSessions(d.sessions);
      setTotals(d.totals);
    }
  };

  const deleteSession = async (id: string, name: string) => {
    if (!confirm(`Supprimer la session de ${name} ? Cette action est irréversible.`)) return;
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/sessions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await refreshData();
      } else {
        alert('Erreur lors de la suppression.');
      }
    } finally {
      setBusy(null);
    }
  };

  const resetAll = async () => {
    if (!confirm('Supprimer TOUTES les sessions et réponses ? Cette action est irréversible.')) return;
    if (!confirm('Confirmez une seconde fois : toutes les données seront effacées définitivement.')) return;
    setBusy('all');
    try {
      const res = await fetch('/api/admin/sessions', { method: 'DELETE' });
      if (res.ok) {
        setSessions([]);
        setTotals({ total_sessions: 0, completed_sessions: 0, total_plays: 0 });
      } else {
        alert('Erreur lors de la réinitialisation.');
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <h1>Administration</h1>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <a href="/api/admin/export" className="btn btn-outline btn-sm" download>
            Exporter CSV
          </a>
          <button
            className="btn btn-outline btn-sm"
            style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
            onClick={resetAll}
            disabled={busy === 'all' || sessions.length === 0}
          >
            {busy === 'all' ? 'Suppression…' : 'Réinitialiser tout'}
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{totals.total_sessions}</div>
          <div className="stat-label">Sessions créées</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totals.completed_sessions}</div>
          <div className="stat-label">Sessions complètes</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totals.total_plays ?? 0}</div>
          <div className="stat-label">Écoutes totales</div>
        </div>
      </div>

      <h2 style={{ marginBottom: '1rem' }}>Sessions</h2>

      {sessions.length === 0 ? (
        <p style={{ color: 'var(--label)' }}>Aucune session enregistrée.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Expert</th>
                <th>Participant</th>
                <th>Début</th>
                <th>Fin</th>
                <th>Lauzes</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sessions.map(s => (
                <tr key={s.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{s.expert_id != null ? `E${s.expert_id}` : '—'}</td>
                  <td>{s.participant}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(s.started_at)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{s.completed_at ? fmtDate(s.completed_at) : '—'}</td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--label)' }}>{lauzes(s.sound_ids)}</td>
                  <td>
                    {s.completed_at ? (
                      <span style={{ color: 'var(--confirm)' }}>Terminé</span>
                    ) : (
                      <span style={{ color: 'var(--label)' }}>En cours</span>
                    )}
                  </td>
                  <td>
                    <button
                      className="btn btn-outline btn-sm"
                      style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                      onClick={() => deleteSession(s.id, s.participant)}
                      disabled={busy === s.id}
                    >
                      {busy === s.id ? '…' : 'Supprimer'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
