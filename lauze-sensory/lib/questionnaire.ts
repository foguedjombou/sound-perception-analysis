// Champs du questionnaire par son, alignés sur le document Word
// « Formulaire d'évaluation psychoacoustique du tintement d'une lauze ».
// Ce module (sans dépendance Node) est importé côté client ET serveur pour
// garder le formulaire, l'API de sauvegarde, le chargeur et l'export cohérents.

// Curseurs 1→5 (chacun a une colonne <clé> et un drapeau <clé>_t « renseigné »).

// Page 2 : impression et qualification du son individuel — page dédiée
// (sa propre lecture audio), remplie avant les pages 3-4.
export const SON_SLIDER_KEYS = [
  // Page 2 – Partie 2 : qualification du son
  'qualite_globale',
  // Page 2 – Partie 3 : descripteurs psychoacoustiques du son (absolus)
  'son_sonie', 'son_hauteur', 'son_rugosite', 'son_force_fluctuation',
  'son_acuite', 'son_tonalite', 'son_brillance',
] as const;

// Pages 3-4 : qualification de la lauze (ensemble), variation psychoacoustique,
// identification géologique et diagnostic.
export const LAUZE_SLIDER_KEYS = [
  // Page 3 – Partie 1 : qualification de la lauze (ensemble)
  'lauze_qualite', 'lauze_saine', 'lauze_coherence', 'lauze_homogeneite', 'lauze_confiance',
  // Page 3 – Partie 3 : variation psychoacoustique (constant ↔ variable)
  'var_sonie', 'var_hauteur', 'var_rugosite', 'var_force_fluctuation',
  'var_acuite', 'var_tonalite', 'var_brillance',
  // Page 4 – Partie 2a : hypothèse sur la qualité de la pierre
  'fissure', 'alteration', 'heterogeneite', 'texture', 'fragilite', 'adaptation_toiture',
  // Niveau de certitude
  'certitude',
] as const;

export const SLIDER_KEYS = [...SON_SLIDER_KEYS, ...LAUZE_SLIDER_KEYS] as const;

// Zones de texte libre.
export const SON_TEXT_KEYS = [
  // Page 2 – Partie 1 : impression globale libre
  'autres_mots',
] as const;

export const LAUZE_TEXT_KEYS = [
  'lauze_son_representatif',
  'ens_description', 'ens_ressemblance', 'ens_sort_du_lot',
  'ens_association', 'ens_indices', 'ens_mots_zones',
  'var_diff_max', 'var_diff_min', 'var_revelateur', 'var_pourquoi',
  'forme_lauze_autre', 'nature_geologique_autre', 'indices_forme',
  'commentaire_final',
] as const;

export const TEXT_KEYS = [...SON_TEXT_KEYS, ...LAUZE_TEXT_KEYS] as const;

// Nombre d'itérations de la Page 2 (impression du son) en début de parcours,
// avant d'enchaîner sur les itérations de la Page 3 (qualification de la
// lauze). Les index de son 0..PAGE2_SOUND_COUNT-1 servent la Page 2, les
// suivants servent la Page 3 — ensemble ils forment la barre de progression
// continue (ex. PAGE2_SOUND_COUNT = 3 pour 3+3 = 6 sons au total).
export const PAGE2_SOUND_COUNT = 3;

// Choix uniques (boutons radio).
export const RADIO_KEYS = ['forme_lauze', 'epaisseur', 'nature_geologique'] as const;

// Colonnes JSON (tableaux) : mots entourés et diagnostic.
export const JSON_KEYS = ['mots', 'diagnostic'] as const;

export type SliderKey = typeof SLIDER_KEYS[number];
export type TextKey = typeof TEXT_KEYS[number];
export type RadioKey = typeof RADIO_KEYS[number];
