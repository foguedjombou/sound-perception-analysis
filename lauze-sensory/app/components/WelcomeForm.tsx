'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EXPERTS } from '@/lib/experts';

{/*
function melanger<T>(tableau: T[]): T[] {
  const resultat = [...tableau];

  for (let i = resultat.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [resultat[i], resultat[j]] = [resultat[j], resultat[i]];
  }

  return resultat;
}
*/}

type RadioField = {
  label: string;
  field: string;
  options: string[];
};

const RADIO_FIELDS: RadioField[] = [
  {
    label: 'Dans quelle catégorie vous situez-vous concernant l\'usage de la lauze ?',
    field: 'experience_lauze',
    options: ['Artisan', 'Carrier', 'Architecte', 'Non expert', 'Autre'],
  },
  {
    label: 'Casque utilisé',
    field: 'casque',
    options: ['Oui', 'Non'],
  },
  {
    label: 'Volume',
    field: 'volume_ecoute',
    options: ['Faible', 'Moyen', 'Fort'],
  },
  {
    label: 'Environnement sonore',
    field: 'environnement_sonore',
    options: ['Calme', 'Légèrement bruyant', 'Bruyant'],
  },
];

const REQUIRED_FIELDS = ['experience_lauze', 'casque', 'environnement_sonore'];

export default function WelcomeForm() {
  {/* const [expertsMelanges] = useState(() => melanger(EXPERTS)); */}

  {/* const [expertId, setExpertId] = useState<number | null>(null); */}
  const [participant, setParticipant] = useState('');
  const [echantillons, setEchantillons] = useState('');
  const [modeleCasque, setModeleCasque] = useState('');
  const [radios, setRadios] = useState<Record<string, string>>({});
  const [experienceLauzeAutre, setExperienceLauzeAutre] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const setRadio = (field: string, value: string) =>
    setRadios(prev => ({ ...prev, [field]: value }));

  {/*
  const canStart =
    expertId !== null &&
    participant.trim().length > 0 &&
    REQUIRED_FIELDS.every(f => !!radios[f]);
  */}
  
  const canStart =
    participant.trim().length > 0 &&
    REQUIRED_FIELDS.every(f => !!radios[f]);

  const start = async () => {
    if (!canStart) return;
  
    // Attribution aléatoire du questionnaire
    const expertAttribue =
      EXPERTS[Math.floor(Math.random() * EXPERTS.length)];
  
    setLoading(true);
    setError('');
  
    try {
{/*
  const start = async () => {
    if (!canStart) return;
    setLoading(true);
    setError('');
    try {
      */}
      const res = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // expert_id: expertId,
          expert_id: expertAttribue.id,
          participant: participant.trim(),
          experience_lauze: radios.experience_lauze,
          experience_lauze_autre:
            radios.experience_lauze === 'Autre' ? experienceLauzeAutre.trim() || null : null,
          echantillons: echantillons.trim() || null,
          casque: radios.casque,
          modele_casque: modeleCasque.trim() || null,
          volume_ecoute: radios.volume_ecoute,
          environnement_sonore: radios.environnement_sonore,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Erreur serveur');
      }
      const { id } = await res.json();
      router.push(`/session/${id}/intro`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inconnue');
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Sélection de l'expert
      <div className="form-section">
        <h2 className="form-section-title">Expérimentations</h2>
        <div className="field">
        
          <label>Quelle expérimentation souhaitez-vous faire?</label>
          <div className="radio-group">
            {EXPERTS.map(e => (
            {expertsMelanges.map(e => (
              <button
                key={e.id}
                type="button"
                className={`radio-option${expertId === e.id ? ' selected' : ''}`}
                onClick={() => setExpertId(e.id)}
              >
                {e.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    */}
    {/* 
      <div className="form-section">
        <h2 className="form-section-title">Expérimentation</h2>
      
        <p>
          Une expérimentation vous sera attribuée au démarrage de l'évaluation.
        </p>
      </div>
     */}
      <hr className="divider" />

      {/* Informations générales */}
      <div className="form-section">
        <h2 className="form-section-title">Informations générales</h2>

        <div className="field">
          <label htmlFor="participant">Identifiant (prénom ou n° attribué)</label>
          <input
            id="participant"
            type="text"
            className="name-input"
            value={participant}
            onChange={e => setParticipant(e.target.value)}
            placeholder="Prénom ou numéro"
            autoFocus
            autoComplete="off"
          />
        </div>

        {RADIO_FIELDS.slice(0, 1).map(rf => (
          <div key={rf.field} className="field">
            <label>{rf.label}</label>
            <div className="radio-group">
              {rf.options.map(opt => (
                <button
                  key={opt}
                  type="button"
                  className={`radio-option${radios[rf.field] === opt ? ' selected' : ''}`}
                  onClick={() => setRadio(rf.field, opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
            {rf.field === 'experience_lauze' && radios.experience_lauze === 'Autre' && (
              <input
                type="text"
                className="name-input"
                style={{ maxWidth: '100%', marginTop: '0.5rem' }}
                value={experienceLauzeAutre}
                onChange={e => setExperienceLauzeAutre(e.target.value)}
                placeholder="Précisez votre expérience…"
                autoComplete="off"
              />
            )}
          </div>
        ))}
      </div>

      <hr className="divider" />

      {/* Conditions d'écoute */}
      <div className="form-section">
        <h2 className="form-section-title">Conditions d'écoute</h2>

        <div className="field">
          <label htmlFor="echantillons">
            Échantillon(s) écouté(s){' '}
            <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
          </label>
          <input
            id="echantillons"
            type="text"
            className="name-input"
            value={echantillons}
            onChange={e => setEchantillons(e.target.value)}
            placeholder="Référence des échantillons…"
            autoComplete="off"
            style={{ maxWidth: '100%' }}
          />
        </div>

        {RADIO_FIELDS.slice(1, 2).map(rf => (
          <div key={rf.field} className="field">
            <label>{rf.label}</label>
            <div className="radio-group">
              {rf.options.map(opt => (
                <button
                  key={opt}
                  type="button"
                  className={`radio-option${radios[rf.field] === opt ? ' selected' : ''}`}
                  onClick={() => setRadio(rf.field, opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="field">
          <label htmlFor="modele">
            Modèle de casque / matériel{' '}
            <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
          </label>
          <input
            id="modele"
            type="text"
            className="name-input"
            value={modeleCasque}
            onChange={e => setModeleCasque(e.target.value)}
            placeholder="Ex. Sony WH-1000XM5…"
            autoComplete="off"
            style={{ maxWidth: '100%' }}
          />
        </div>

        {RADIO_FIELDS.slice(2).map(rf => (
          <div key={rf.field} className="field">
            <label>
              {rf.label}
              {rf.field === 'volume_ecoute' && (
                <>
                  {' '}
                  <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
                </>
              )}
            </label>
            <div className="radio-group">
              {rf.options.map(opt => (
                <button
                  key={opt}
                  type="button"
                  className={`radio-option${radios[rf.field] === opt ? ' selected' : ''}`}
                  onClick={() => setRadio(rf.field, opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* {!canStart && (expertId !== null || participant.trim().length > 0) && (*/}
      {!canStart && participant.trim().length > 0 && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginBottom: '1rem' }}>
          Veuillez renseigner tous les champs obligatoires.
        </p>
      )}

      <div className="page-actions">
        <button className="btn" onClick={start} disabled={!canStart || loading}>
          {loading ? 'Préparation…' : 'Commencer l\'évaluation'}
        </button>
      </div>
    </div>
  );
}
