'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import AudioPlayer from './AudioPlayer';
import SliderDescriptor from './SliderDescriptor';

// ── Constants ────────────────────────────────────────────────────────────────

const WORDS = [
  'clair', 'sourd', 'métallique', 'cassé', 'plein', 'sec',
  'vibrant', 'terne', 'franc', 'fêlé', 'cristallin', 'mat',
] as const;

const P1_DESCRIPTORS = [
  { key: 'qualite_globale', left: 'Très mauvais', right: 'Excellent', label: 'Qualité globale du son' },
  { key: 'qualite_pierre', left: 'Très mauvaise qualité', right: 'Très bonne qualité', label: 'Qualité de pierre évoquée' },
  { key: 'confiance_p1', left: 'Pas du tout', right: 'Tout à fait', label: 'Confiance dans votre jugement' },
] as const;

const P3_DESCRIPTORS = [
  { key: 'brillance', label: 'Brillance', desc: 'Présence de sons aigus qui donnent un côté « éclatant » ; un son mat semble éteint.', left: 'Très mat', right: 'Très brillant' },
  { key: 'clarte', label: 'Clarté', desc: 'Facilité à distinguer nettement le son ; un son confus paraît brouillé.', left: 'Très confus', right: 'Très clair' },
  { key: 'purete', label: 'Pureté', desc: 'Son « propre », proche d\'une note unique, sans bruit parasite.', left: 'Très impur', right: 'Très pur' },
  { key: 'hauteur', label: 'Hauteur', desc: 'Position du son, du plus grave (bas) au plus aigu (haut).', left: 'Très grave', right: 'Très aigu' },
  { key: 'intensite', label: 'Intensité', desc: 'Force / volume ressenti du son.', left: 'Très faible', right: 'Très forte' },
  { key: 'duree_resonance', label: 'Durée de résonance', desc: 'Temps pendant lequel le son continue après le choc.', left: 'Très courte', right: 'Très longue' },
  { key: 'son_metallique', label: 'Son métallique', desc: 'Ressemblance avec le tintement d\'un métal.', left: 'Pas du tout', right: 'Extrêmement métallique' },
  { key: 'stabilite', label: 'Stabilité', desc: 'Le son reste-t-il constant, ou fluctue-t-il / se casse-t-il ?', left: 'Très instable', right: 'Très stable' },
  { key: 'richesse_harmonique', label: 'Richesse harmonique', desc: 'Nombre de résonances superposées ; un son riche paraît « plein ».', left: 'Très pauvre', right: 'Très riche' },
  { key: 'regularite', label: 'Régularité', desc: 'Régularité du son dans le temps, sans à-coups.', left: 'Très irrégulier', right: 'Très régulier' },
  { key: 'nettete_attaque', label: "Netteté de l'attaque", desc: 'Franchise du tout début du son, au moment du choc.', left: 'Très floue', right: 'Très nette' },
  { key: 'sensation_vibration', label: 'Sensation de vibration', desc: 'Impression que le son « vibre » longtemps, vs étouffé.', left: 'Très amortie', right: 'Très vibrante' },
] as const;

const P4_DESCRIPTORS = [
  { key: 'fissure', left: 'Très fissurée', right: 'Pas fissurée' },
  { key: 'alteration', left: 'Très altérée', right: 'Très saine' },
  { key: 'heterogeneite', left: 'Très hétérogène', right: 'Très homogène' },
  { key: 'texture', left: 'Texture grossière', right: 'Texture fine' },
  { key: 'fragilite', left: 'Très fragile', right: 'Très résistante' },
  { key: 'adaptation_toiture', left: 'Pas du tout', right: 'Tout à fait', label: 'Adaptée pour une toiture' },
] as const;

const DIAGNOSTICS = [
  'Fissure interne', 'Fissure ouverte', 'Délamination',
  'Texture homogène', 'Texture hétérogène',
  'Pierre saine', 'Pierre altérée', 'Impossible à dire',
] as const;

type P1Key = typeof P1_DESCRIPTORS[number]['key'];
type P3Key = typeof P3_DESCRIPTORS[number]['key'];
type P4Key = typeof P4_DESCRIPTORS[number]['key'];
type SliderState = { value: number; touched: boolean };

// ── Types ────────────────────────────────────────────────────────────────────

interface Initial {
  play_count: number;
  filename: string;
  p1: Record<P1Key, SliderState>;
  mots: string[];
  autres_mots: string;
  association: string;
  indices_jugement: string;
  p3: Record<P3Key, SliderState>;
  p4: Record<P4Key, SliderState>;
  certitude: SliderState;
  diagnostic: string[];
  commentaire_final: string;
}

interface Props {
  sessionId: string;
  soundIdx: number;
  total: number;
  initial: Initial;
}

// ── Component ────────────────────────────────────────────────────────────────

export default function EvalForm({ sessionId, soundIdx, total, initial }: Props) {
  const router = useRouter();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playCountRef = useRef(initial.play_count);

  const [p1, setP1] = useState<Record<P1Key, SliderState>>(initial.p1);
  const [mots, setMots] = useState<string[]>(initial.mots);
  const [autresMots, setAutresMots] = useState(initial.autres_mots);
  const [association, setAssociation] = useState(initial.association);
  const [indicesJugement, setIndicesJugement] = useState(initial.indices_jugement);
  const [p3, setP3] = useState<Record<P3Key, SliderState>>(initial.p3);
  const [p4, setP4] = useState<Record<P4Key, SliderState>>(initial.p4);
  const [certitude, setCertitude] = useState<SliderState>(initial.certitude);
  const [diagnostic, setDiagnostic] = useState<string[]>(initial.diagnostic);
  const [commentaireFinal, setCommentaireFinal] = useState(initial.commentaire_final);
  const [saving, setSaving] = useState(false);

  // Use refs to always capture latest state without stale closures
  const p1Ref = useRef(p1); p1Ref.current = p1;
  const motsRef = useRef(mots); motsRef.current = mots;
  const autresMotsRef = useRef(autresMots); autresMotsRef.current = autresMots;
  const associationRef = useRef(association); associationRef.current = association;
  const indicesRef = useRef(indicesJugement); indicesRef.current = indicesJugement;
  const p3Ref = useRef(p3); p3Ref.current = p3;
  const p4Ref = useRef(p4); p4Ref.current = p4;
  const certitudeRef = useRef(certitude); certitudeRef.current = certitude;
  const diagnosticRef = useRef(diagnostic); diagnosticRef.current = diagnostic;
  const commentaireRef = useRef(commentaireFinal); commentaireRef.current = commentaireFinal;

  const buildPayload = useCallback(() => {
    const payload: Record<string, unknown> = {
      play_count: playCountRef.current,
      mots: JSON.stringify(motsRef.current),
      autres_mots: autresMotsRef.current,
      association: associationRef.current,
      indices_jugement: indicesRef.current,
      diagnostic: JSON.stringify(diagnosticRef.current),
      commentaire_final: commentaireRef.current,
    };
    for (const d of P1_DESCRIPTORS) {
      payload[d.key] = p1Ref.current[d.key].value;
      payload[`${d.key}_t`] = p1Ref.current[d.key].touched ? 1 : 0;
    }
    for (const d of P3_DESCRIPTORS) {
      payload[d.key] = p3Ref.current[d.key].value;
      payload[`${d.key}_t`] = p3Ref.current[d.key].touched ? 1 : 0;
    }
    for (const d of P4_DESCRIPTORS) {
      payload[d.key] = p4Ref.current[d.key].value;
      payload[`${d.key}_t`] = p4Ref.current[d.key].touched ? 1 : 0;
    }
    payload.certitude = certitudeRef.current.value;
    payload.certitude_t = certitudeRef.current.touched ? 1 : 0;
    return payload;
  }, []);

  const doSave = useCallback(() => {
    fetch(`/api/session/${sessionId}/phase1/${soundIdx}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload()),
    }).catch(console.error);
  }, [sessionId, soundIdx, buildPayload]);

  const scheduleSave = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(doSave, 500);
  }, [doSave]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const onP1Change = (key: P1Key, v: number) => {
    setP1(prev => ({ ...prev, [key]: { value: v, touched: true } }));
    scheduleSave();
  };

  const toggleMot = (mot: string) => {
    setMots(prev => {
      const next = prev.includes(mot) ? prev.filter(m => m !== mot) : [...prev, mot];
      return next;
    });
    scheduleSave();
  };

  const onP3Change = (key: P3Key, v: number) => {
    setP3(prev => ({ ...prev, [key]: { value: v, touched: true } }));
    scheduleSave();
  };

  const onP4Change = (key: P4Key, v: number) => {
    setP4(prev => ({ ...prev, [key]: { value: v, touched: true } }));
    scheduleSave();
  };

  const onCertitudeChange = (v: number) => {
    setCertitude({ value: v, touched: true });
    scheduleSave();
  };

  const toggleDiagnostic = (item: string) => {
    setDiagnostic(prev =>
      prev.includes(item) ? prev.filter(d => d !== item) : [...prev, item]
    );
    scheduleSave();
  };

  const onPlayCount = useCallback((count: number) => {
    playCountRef.current = count;
    scheduleSave();
  }, [scheduleSave]);

  // ── Validation ────────────────────────────────────────────────────────────

  const allP1Touched = P1_DESCRIPTORS.every(d => p1[d.key].touched);
  const allP3Touched = P3_DESCRIPTORS.every(d => p3[d.key].touched);
  const allP4Touched = P4_DESCRIPTORS.every(d => p4[d.key].touched);
  const canContinue = allP1Touched && allP3Touched && allP4Touched && certitude.touched;

  const touchedCount =
    P1_DESCRIPTORS.filter(d => p1[d.key].touched).length +
    P3_DESCRIPTORS.filter(d => p3[d.key].touched).length +
    P4_DESCRIPTORS.filter(d => p4[d.key].touched).length +
    (certitude.touched ? 1 : 0);
  const totalRequired = P1_DESCRIPTORS.length + P3_DESCRIPTORS.length + P4_DESCRIPTORS.length + 1;

  // ── Navigation ────────────────────────────────────────────────────────────

  const next = async () => {
    if (!canContinue) return;
    setSaving(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    await fetch(`/api/session/${sessionId}/phase1/${soundIdx}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload()),
    });
    if (soundIdx < total - 1) {
      router.push(`/session/${sessionId}/phase1/${soundIdx + 1}`);
    } else {
      router.push(`/session/${sessionId}/compare`);
    }
  };

  const progressPct = ((soundIdx + 1) / total) * 100;
  const sonLabel = String.fromCharCode(65 + soundIdx); // A, B, C, D, E

  return (
    <div>
      {/* Progress */}
      <div className="progress-bar">
        <span className="progress-label">Son {sonLabel} — {soundIdx + 1} / {total}</span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {/* Audio */}
      <AudioPlayer
        src={`/sounds/${encodeURIComponent(initial.filename)}`}
        onPlayCountChange={onPlayCount}
        initialPlayCount={initial.play_count}
        label={`Son ${sonLabel}`}
      />

      {/* ── Partie 1 ──────────────────────────────────────────────────────── */}
      <div className="form-section-header">
        <h2>Partie 1 – Impression globale</h2>
        <p className="section-sub">Positionnez-vous sur chaque échelle de 1 à 5.</p>
      </div>

      <div className="descriptors-block">
        <div className="descriptors-header">
          <span></span>
          <span className="center-label">← 1 ——— 3 ——— 5 →</span>
          <span></span>
          <span></span>
        </div>
        {P1_DESCRIPTORS.map(d => (
          <SliderDescriptor
            key={d.key}
            label={d.label}
            leftLabel={d.left}
            rightLabel={d.right}
            value={p1[d.key].value}
            touched={p1[d.key].touched}
            onChange={v => onP1Change(d.key, v)}
          />
        ))}
      </div>

      {/* ── Partie 2 ──────────────────────────────────────────────────────── */}
      <div className="form-section-header">
        <h2>Partie 2 – Descripteurs libres</h2>
        <p className="section-sub">Tous les champs sont facultatifs.</p>
      </div>

      <div className="field">
        <label>Entourez les mots qui correspondent le mieux à ce son (plusieurs possibles)</label>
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

      <div className="field">
        <label htmlFor="autres-mots">Autres mots</label>
        <textarea
          id="autres-mots"
          rows={2}
          value={autresMots}
          onChange={e => { setAutresMots(e.target.value); scheduleSave(); }}
          placeholder="Mots supplémentaires…"
        />
      </div>

      <div className="field">
        <label htmlFor="association">En un mot ou deux, à quoi ce son vous fait-il penser ?</label>
        <textarea
          id="association"
          rows={2}
          value={association}
          onChange={e => { setAssociation(e.target.value); scheduleSave(); }}
          placeholder="Association libre…"
        />
      </div>

      <div className="field">
        <label htmlFor="indices">Quels indices vous ont permis de juger la qualité de la pierre ?</label>
        <textarea
          id="indices"
          rows={2}
          value={indicesJugement}
          onChange={e => { setIndicesJugement(e.target.value); scheduleSave(); }}
          placeholder="Indices perçus…"
        />
      </div>

      {/* ── Partie 3 ──────────────────────────────────────────────────────── */}
      <div className="form-section-header">
        <h2>Partie 3 – Descripteurs psychoacoustiques</h2>
        <p className="section-sub">
          Pour chaque caractéristique, une définition est donnée. Positionnez-vous de 1 à 5.
        </p>
      </div>

      <div className="descriptors-block">
        {P3_DESCRIPTORS.map(d => (
          <SliderDescriptor
            key={d.key}
            label={d.label}
            description={d.desc}
            leftLabel={d.left}
            rightLabel={d.right}
            value={p3[d.key].value}
            touched={p3[d.key].touched}
            onChange={v => onP3Change(d.key, v)}
          />
        ))}
      </div>

      {/* ── Partie 4 ──────────────────────────────────────────────────────── */}
      <div className="form-section-header">
        <h2>Partie 4 – Hypothèses sur la pierre</h2>
        <p className="section-sub">Selon vous, d'après le son, cette pierre est :</p>
      </div>

      <div className="descriptors-block">
        <div className="descriptors-header">
          <span></span>
          <span className="center-label">← 1 ——— 3 ——— 5 →</span>
          <span></span>
          <span></span>
        </div>
        {P4_DESCRIPTORS.map(d => (
          <SliderDescriptor
            key={d.key}
            label={'label' in d ? d.label : undefined}
            leftLabel={d.left}
            rightLabel={d.right}
            value={p4[d.key].value}
            touched={p4[d.key].touched}
            onChange={v => onP4Change(d.key, v)}
          />
        ))}
      </div>

      {/* ── Partie 5 ──────────────────────────────────────────────────────── */}
      <div className="form-section-header">
        <h2>Partie 5 – Niveau de certitude</h2>
      </div>

      <div className="descriptors-block">
        <div className="descriptors-header">
          <span></span>
          <span className="center-label">← 1 ——— 3 ——— 5 →</span>
          <span></span>
          <span></span>
        </div>
        <SliderDescriptor
          label="Je suis certain de mon jugement"
          leftLabel="Pas du tout"
          rightLabel="Tout à fait"
          value={certitude.value}
          touched={certitude.touched}
          onChange={onCertitudeChange}
        />
      </div>

      {/* ── Partie 6 ──────────────────────────────────────────────────────── */}
      <div className="form-section-header">
        <h2>Partie 6 – Diagnostic final <span style={{ fontSize: '0.85rem', color: 'var(--label)', fontFamily: 'var(--font-sans)' }}>(experts uniquement)</span></h2>
        <p className="section-sub">En synthèse, quelle est votre conclusion sur ce que révèle le son ?</p>
      </div>

      <div className="field">
        <label>Sélectionnez une ou plusieurs options</label>
        <div className="checkbox-grid">
          {DIAGNOSTICS.map(item => (
            <button
              key={item}
              type="button"
              className={`checkbox-item${diagnostic.includes(item) ? ' checked' : ''}`}
              onClick={() => toggleDiagnostic(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="commentaire">Commentaires <span style={{ fontStyle: 'italic' }}>(facultatif)</span></label>
        <textarea
          id="commentaire"
          rows={3}
          value={commentaireFinal}
          onChange={e => { setCommentaireFinal(e.target.value); scheduleSave(); }}
          placeholder="Remarques libres…"
        />
      </div>

      {/* ── Validation & navigation ───────────────────────────────────────── */}
      {!canContinue && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginBottom: '0.5rem' }}>
          Curseurs renseignés : {touchedCount} / {totalRequired} — positionnez tous les curseurs des parties 1 à 5 pour continuer.
        </p>
      )}

      <div className="page-actions">
        <button className="btn" onClick={next} disabled={!canContinue || saving}>
          {saving
            ? 'Sauvegarde…'
            : soundIdx < total - 1
            ? 'Son suivant'
            : 'Passer à la comparaison'}
        </button>
      </div>
    </div>
  );
}
