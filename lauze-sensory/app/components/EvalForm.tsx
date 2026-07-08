'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import AudioPlayer, { type AudioPlayerHandle } from './AudioPlayer';
import SliderDescriptor from './SliderDescriptor';
import { SLIDER_KEYS, TEXT_KEYS } from '@/lib/questionnaire';

// ── Définition des questions (fidèle au document Word) ───────────────────────

const WORDS = [
  'clair', 'sourd', 'métallique', 'cassé', 'plein', 'sec',
  'vibrant', 'terne', 'franc', 'fêlé', 'cristallin', 'mat',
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
  { key: 'son_asperite', label: 'Aspérité', desc: 'Sensation de rugosité.', left: 'Aucune aspérité', right: 'Forte aspérité' },
  { key: 'son_brillance', label: 'Brillance', desc: 'Présence de sons aigus qui donnent de l\'éclat ; un son mat semble éteint.', left: 'Très mat', right: 'Très brillant' },
] as const;

// Page 3 – Partie 1 : qualification de la lauze (ensemble de ses sons)
const LAUZE_SLIDERS = [
  { key: 'lauze_qualite', label: 'D\'après l\'ensemble de ses sons, quelle qualité attribuez-vous à cette lauze ?', left: 'Très mauvaise', right: 'Très bonne' },
  { key: 'lauze_saine', label: 'Cette lauze « sonne-t-elle saine » ?', left: 'Pas du tout', right: 'Tout à fait' },
  { key: 'lauze_coherence', label: 'Les sons de cette lauze donnent-ils une impression cohérente (comme venant d\'une même pierre) ?', left: 'Incohérents', right: 'Très cohérents' },
  { key: 'lauze_homogeneite', label: 'Globalement, cette lauze vous paraît-elle plutôt homogène ou hétérogène ?', left: 'Très homogène', right: 'Très hétérogène' },
] as const;
const LAUZE_CONFIANCE = {
  key: 'lauze_confiance', label: 'Quel est votre niveau de confiance dans ce jugement d\'ensemble ?',
  left: 'Pas du tout', right: 'Tout à fait',
} as const;

// Page 3 – Partie 2 : description libre (ensemble)
const ENS_TEXT = [
  { key: 'ens_description', label: 'En quelques mots, comment décririez-vous les sons de cette lauze ?' },
  { key: 'ens_ressemblance', label: 'Les sons se ressemblent-ils, ou entendez-vous des différences ? Lesquelles ?' },
  { key: 'ens_sort_du_lot', label: 'Y a-t-il un son qui « sort du lot » ? Décrivez-le avec vos propres mots.' },
  { key: 'ens_association', label: 'À quoi vous font penser ces sons (image, matière, objet) ?' },
  { key: 'ens_indices', label: 'Quels indices sonores vous ont servi à juger la santé / la qualité de cette lauze ?' },
  { key: 'ens_mots_zones', label: 'Emploieriez-vous les mêmes mots pour tous les sons, ou des mots différents selon les zones ?' },
] as const;

// Page 3 – Partie 3 : variation psychoacoustique (8 attributs)
const VAR_PSY = [
  { key: 'var_sonie', label: 'Sonie' },
  { key: 'var_hauteur', label: 'Hauteur' },
  { key: 'var_rugosite', label: 'Rugosité' },
  { key: 'var_force_fluctuation', label: 'Force de fluctuation' },
  { key: 'var_acuite', label: 'Acuité' },
  { key: 'var_tonalite', label: 'Tonalité' },
  { key: 'var_asperite', label: 'Aspérité' },
  { key: 'var_brillance', label: 'Brillance' },
] as const;
const VAR_TEXT = [
  { key: 'var_diff_max', label: 'Sur quel attribut les sons de cette lauze diffèrent-ils le plus nettement ? (un des 8)' },
  { key: 'var_diff_min', label: 'Sur quel attribut sont-ils au contraire les plus semblables ? (un des 8)' },
  { key: 'var_revelateur', label: 'Quel attribut vous semble le plus révélateur d\'un défaut sur cette lauze ? (un des 8)' },
  { key: 'var_pourquoi', label: 'Pourquoi ?' },
] as const;

// Page 4 – Partie 1 : identification forme & nature géologique
const FORME_OPTIONS = ['Rectangulaire', 'Trapézoïdale', 'Arrondie', 'Irrégulière', 'Autre'] as const;
const EPAISSEUR_OPTIONS = ['Fine', 'Moyenne', 'Épaisse'] as const;
const NATURE_OPTIONS = ['Schiste', 'Ardoise', 'Calcaire', 'Grès', 'Gneiss', 'Autre / Ne sais pas'] as const;

// Page 4 – Partie 2a : hypothèse sur la qualité de la pierre
const HYP = [
  { key: 'fissure', left: 'Très fissurée', right: 'Pas fissurée' },
  { key: 'alteration', left: 'Très altérée', right: 'Très saine' },
  { key: 'heterogeneite', left: 'Très hétérogène', right: 'Très homogène' },
  { key: 'texture', left: 'Texture grossière', right: 'Texture fine' },
  { key: 'fragilite', left: 'Très fragile', right: 'Très résistante' },
  { key: 'adaptation_toiture', label: 'Adaptée pour une toiture', left: 'Pas du tout', right: 'Tout à fait' },
] as const;

const DIAGNOSTICS = [
  'Fissure interne', 'Fissure ouverte', 'Délamination',
  'Texture homogène', 'Texture hétérogène',
  'Pierre saine', 'Pierre altérée', 'Impossible à dire',
] as const;

const CERTITUDE = {
  key: 'certitude', label: 'Je suis certain de mon jugement',
  left: 'Pas du tout', right: 'Tout à fait',
} as const;

const SCALE_LEGEND = '← 1 ——— 3 ——— 5 →';

// ── Types ────────────────────────────────────────────────────────────────────

type SliderState = { value: number; touched: boolean };

interface Initial {
  play_count: number;
  filename: string;
  sliders: Record<string, SliderState>;
  texts: Record<string, string>;
  mots: string[];
  diagnostic: string[];
  forme_lauze: string;
  epaisseur: string;
  nature_geologique: string;
}

interface Props {
  sessionId: string;
  soundIdx: number;
  total: number;
  initial: Initial;
}

// ── Composant ────────────────────────────────────────────────────────────────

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

export default function EvalForm({ sessionId, soundIdx, total, initial }: Props) {
  const router = useRouter();
  const audioRef = useRef<AudioPlayerHandle>(null);
  const replay = useCallback(() => audioRef.current?.replay(), []);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playCountRef = useRef(initial.play_count);

  const [sliders, setSliders] = useState<Record<string, SliderState>>(initial.sliders);
  const [texts, setTexts] = useState<Record<string, string>>(initial.texts);
  const [mots, setMots] = useState<string[]>(initial.mots);
  const [diagnostic, setDiagnostic] = useState<string[]>(initial.diagnostic);
  const [formeLauze, setFormeLauze] = useState(initial.forme_lauze);
  const [epaisseur, setEpaisseur] = useState(initial.epaisseur);
  const [natureGeologique, setNatureGeologique] = useState(initial.nature_geologique);
  const [saving, setSaving] = useState(false);

  // Refs pour capturer l'état le plus récent lors des sauvegardes différées.
  const slidersRef = useRef(sliders); slidersRef.current = sliders;
  const textsRef = useRef(texts); textsRef.current = texts;
  const motsRef = useRef(mots); motsRef.current = mots;
  const diagnosticRef = useRef(diagnostic); diagnosticRef.current = diagnostic;
  const formeRef = useRef(formeLauze); formeRef.current = formeLauze;
  const epaisseurRef = useRef(epaisseur); epaisseurRef.current = epaisseur;
  const natureRef = useRef(natureGeologique); natureRef.current = natureGeologique;

  const buildPayload = useCallback(() => {
    const payload: Record<string, unknown> = {
      play_count: playCountRef.current,
      mots: JSON.stringify(motsRef.current),
      diagnostic: JSON.stringify(diagnosticRef.current),
      forme_lauze: formeRef.current,
      epaisseur: epaisseurRef.current,
      nature_geologique: natureRef.current,
    };
    for (const k of SLIDER_KEYS) {
      const s = slidersRef.current[k];
      payload[k] = s.value;
      payload[`${k}_t`] = s.touched ? 1 : 0;
    }
    for (const k of TEXT_KEYS) {
      payload[k] = textsRef.current[k] ?? '';
    }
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
  const toggleDiagnostic = (item: string) => {
    setDiagnostic(prev => (prev.includes(item) ? prev.filter(d => d !== item) : [...prev, item]));
    scheduleSave();
  };
  const onPlayCount = useCallback((count: number) => {
    playCountRef.current = count;
    scheduleSave();
  }, [scheduleSave]);

  // ── Validation ──────────────────────────────────────────────────────────────

  const allSlidersTouched = SLIDER_KEYS.every(k => sliders[k]?.touched);
  const identificationComplete = !!formeLauze && !!epaisseur && !!natureGeologique;
  const canContinue = allSlidersTouched && identificationComplete;

  const touchedCount = SLIDER_KEYS.filter(k => sliders[k]?.touched).length;

  // ── Navigation ──────────────────────────────────────────────────────────────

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

      {/* ══ Reconnaissance du son ══════════════════════════════════════════════ */}
      {/* Impression globale libre */}
      <div className="form-section-header">
<<<<<<< Updated upstream
        <h2>Impression globale libre</h2>
        <p className="section-sub">Tous les champs sont facultatifs.</p>
      </div>

      <div className="field">
        <label htmlFor="autres_mots">Autres mots</label>
        <textarea
          id="autres_mots"
          rows={2}
          value={texts.autres_mots ?? ''}
          onChange={e => setText('autres_mots', e.target.value)}
          placeholder="Mots supplémentaires…"
        />
      </div>

      <div className="field">
        <label htmlFor="association">En un mot ou deux, à quoi ce son vous fait-il penser ?</label>
        <textarea
          id="association"
          rows={2}
          value={texts.association ?? ''}
          onChange={e => setText('association', e.target.value)}
          placeholder="Association libre…"
        />
      </div>

      <div className="field">
        <label htmlFor="indices_jugement">Quels indices vous ont permis de juger la qualité de la pierre ?</label>
        <textarea
          id="indices_jugement"
          rows={2}
          value={texts.indices_jugement ?? ''}
          onChange={e => setText('indices_jugement', e.target.value)}
          placeholder="Indices perçus…"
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
=======
        <h2>Partie 1 – Impression globale <ReplayBtn onClick={replay} /></h2>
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
        <h2>Partie 2 – Descripteurs libres <ReplayBtn onClick={replay} /></h2>
        <p className="section-sub">Tous les champs sont facultatifs.</p>
>>>>>>> Stashed changes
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

      {/* Partie B – Descripteurs psychoacoustiques du son */}
      <div className="form-section-header">
<<<<<<< Updated upstream
        <h2>Descripteurs psychoacoustiques du son</h2>
=======
        <h2>Partie 3 – Descripteurs psychoacoustiques <ReplayBtn onClick={replay} /></h2>
>>>>>>> Stashed changes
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

      {/* ══ Qualification de la lauze (ensemble de ses sons) ═══════════════════ */}
      <div className="form-section-header">
<<<<<<< Updated upstream
        <h2>Qualification de la lauze</h2>
        <p className="section-sub">
          Jugement d&apos;après l&apos;ensemble des sons de cette lauze.
        </p>
      </div>

      <div className="descriptors-block">
        {scaleHeader}
        {LAUZE_SLIDERS.map(d => (
          <SliderDescriptor
            key={d.key}
            label={d.label}
            leftLabel={d.left}
            rightLabel={d.right}
            value={sliders[d.key].value}
            touched={sliders[d.key].touched}
            onChange={v => setSlider(d.key, v)}
          />
        ))}
      </div>

      <div className="field">
        <label htmlFor="lauze_son_representatif">
          Si vous ne deviez retenir qu&apos;un son comme représentatif de cette lauze, lequel ?{' '}
          <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
        </label>
        <textarea
          id="lauze_son_representatif"
          rows={2}
          value={texts.lauze_son_representatif ?? ''}
          onChange={e => setText('lauze_son_representatif', e.target.value)}
          placeholder="Son représentatif…"
        />
      </div>

      <div className="descriptors-block">
        <SliderDescriptor
          label={LAUZE_CONFIANCE.label}
          leftLabel={LAUZE_CONFIANCE.left}
          rightLabel={LAUZE_CONFIANCE.right}
          value={sliders[LAUZE_CONFIANCE.key].value}
          touched={sliders[LAUZE_CONFIANCE.key].touched}
          onChange={v => setSlider(LAUZE_CONFIANCE.key, v)}
        />
      </div>

      {/* Description libre de la lauze */}
      <div className="form-section-header">
        <h2>Description libre de la lauze</h2>
        <p className="section-sub">Tous les champs sont facultatifs.</p>
      </div>

      {ENS_TEXT.map(q => (
        <div className="field" key={q.key}>
          <label htmlFor={q.key}>{q.label}</label>
          <textarea
            id={q.key}
            rows={2}
            value={texts[q.key] ?? ''}
            onChange={e => setText(q.key, e.target.value)}
            placeholder="Votre réponse…"
          />
        </div>
      ))}

      {/* Variation psychoacoustique */}
      <div className="form-section-header">
        <h2>Variation psychoacoustique</h2>
        <p className="section-sub">
          Pour chaque attribut, les sons de cette lauze restent-ils constants ou varient-ils d&apos;un son à l&apos;autre ?
        </p>
=======
        <h2>Partie 4 – Hypothèses sur la pierre <ReplayBtn onClick={replay} /></h2>
        <p className="section-sub">Selon vous, d'après le son, cette pierre est :</p>
>>>>>>> Stashed changes
      </div>

      <div className="descriptors-block">
        <div className="descriptors-header">
          <span></span>
          <span className="center-label">Constant ←——→ Très variable</span>
          <span></span>
          <span></span>
        </div>
        {VAR_PSY.map(d => (
          <SliderDescriptor
            key={d.key}
            label={d.label}
            leftLabel="Constant"
            rightLabel="Très variable"
            value={sliders[d.key].value}
            touched={sliders[d.key].touched}
            onChange={v => setSlider(d.key, v)}
          />
        ))}
      </div>

      {VAR_TEXT.map(q => (
        <div className="field" key={q.key}>
          <label htmlFor={q.key}>
            {q.label}{' '}
            <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
          </label>
          <textarea
            id={q.key}
            rows={2}
            value={texts[q.key] ?? ''}
            onChange={e => setText(q.key, e.target.value)}
            placeholder="Votre réponse…"
          />
        </div>
      ))}

      {/* ══ Qualification géologique ═══════════════════════════════════════════ */}
      {/* Identification de la forme et de la nature géologique */}
      <div className="form-section-header">
        <h2>Identification de la forme et de la nature géologique</h2>
      </div>

      <div className="field">
        <label>Forme de la lauze</label>
        <div className="radio-group">
          {FORME_OPTIONS.map(opt => (
            <button
              key={opt}
              type="button"
              className={`radio-option${formeLauze === opt ? ' selected' : ''}`}
              onClick={() => { setFormeLauze(opt); scheduleSave(); }}
            >
              {opt}
            </button>
          ))}
        </div>
        {formeLauze === 'Autre' && (
          <input
            type="text"
            className="name-input"
            style={{ maxWidth: '100%', marginTop: '0.5rem' }}
            value={texts.forme_lauze_autre ?? ''}
            onChange={e => setText('forme_lauze_autre', e.target.value)}
            placeholder="Précisez la forme…"
            autoComplete="off"
          />
        )}
      </div>

      <div className="field">
        <label>Épaisseur</label>
        <div className="radio-group">
          {EPAISSEUR_OPTIONS.map(opt => (
            <button
              key={opt}
              type="button"
              className={`radio-option${epaisseur === opt ? ' selected' : ''}`}
              onClick={() => { setEpaisseur(opt); scheduleSave(); }}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>Nature géologique présumée</label>
        <div className="radio-group">
          {NATURE_OPTIONS.map(opt => (
            <button
              key={opt}
              type="button"
              className={`radio-option${natureGeologique === opt ? ' selected' : ''}`}
              onClick={() => { setNatureGeologique(opt); scheduleSave(); }}
            >
              {opt}
            </button>
          ))}
        </div>
        {natureGeologique === 'Autre / Ne sais pas' && (
          <input
            type="text"
            className="name-input"
            style={{ maxWidth: '100%', marginTop: '0.5rem' }}
            value={texts.nature_geologique_autre ?? ''}
            onChange={e => setText('nature_geologique_autre', e.target.value)}
            placeholder="Précisez la nature…"
            autoComplete="off"
          />
        )}
      </div>

      <div className="field">
        <label htmlFor="indices_forme">
          Indices ayant guidé votre réponse{' '}
          <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
        </label>
        <textarea
          id="indices_forme"
          rows={2}
          value={texts.indices_forme ?? ''}
          onChange={e => setText('indices_forme', e.target.value)}
          placeholder="Indices perçus…"
        />
      </div>

      {/* Hypothèse sur la qualité de la pierre */}
      <div className="form-section-header">
        <h2>Hypothèse sur la qualité de la pierre</h2>
        <p className="section-sub">Selon vous, d&apos;après le son, cette pierre est :</p>
      </div>

      <div className="descriptors-block">
        {scaleHeader}
        {HYP.map(d => (
          <SliderDescriptor
            key={d.key}
            label={'label' in d ? d.label : undefined}
            leftLabel={d.left}
            rightLabel={d.right}
            value={sliders[d.key].value}
            touched={sliders[d.key].touched}
            onChange={v => setSlider(d.key, v)}
          />
        ))}
      </div>

      {/* Diagnostic (experts uniquement) */}
      <div className="form-section-header">
<<<<<<< Updated upstream
        <h2>
          Diagnostic{' '}
          <span style={{ fontSize: '0.85rem', color: 'var(--label)', fontFamily: 'var(--font-sans)' }}>
            (experts uniquement)
          </span>
        </h2>
        <p className="section-sub">
          En synthèse : quelle est votre conclusion sur ce que révèle le son ?
        </p>
=======
        <h2>Partie 5 – Niveau de certitude <ReplayBtn onClick={replay} /></h2>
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
        <h2>Partie 6 – Diagnostic final <span style={{ fontSize: '0.85rem', color: 'var(--label)', fontFamily: 'var(--font-sans)' }}>(experts uniquement)</span> <ReplayBtn onClick={replay} /></h2>
        <p className="section-sub">En synthèse, quelle est votre conclusion sur ce que révèle le son ?</p>
>>>>>>> Stashed changes
      </div>

      <div className="field">
        <label>Sélectionnez la réponse principale</label>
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
        <label htmlFor="commentaire_final">
          Commentaires <span style={{ fontStyle: 'italic' }}>(facultatif)</span>
        </label>
        <textarea
          id="commentaire_final"
          rows={3}
          value={texts.commentaire_final ?? ''}
          onChange={e => setText('commentaire_final', e.target.value)}
          placeholder="Remarques libres…"
        />
      </div>

      {/* Niveau de certitude */}
      <div className="descriptors-block" style={{ marginTop: '1.5rem' }}>
        {scaleHeader}
        <SliderDescriptor
          label={CERTITUDE.label}
          leftLabel={CERTITUDE.left}
          rightLabel={CERTITUDE.right}
          value={sliders[CERTITUDE.key].value}
          touched={sliders[CERTITUDE.key].touched}
          onChange={v => setSlider(CERTITUDE.key, v)}
        />
      </div>

      {/* ── Validation & navigation ─────────────────────────────────────────── */}
      {!canContinue && (
        <p style={{ fontSize: '0.82rem', color: 'var(--label)', marginBottom: '0.5rem' }}>
          Curseurs renseignés : {touchedCount} / {SLIDER_KEYS.length} — positionnez tous les curseurs
          {!identificationComplete && ' et renseignez la forme, l\'épaisseur et la nature géologique'} pour continuer.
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
