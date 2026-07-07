// Champs du questionnaire par son, alignés sur le document Word
// « Formulaire d'évaluation psychoacoustique du tintement d'une lauze ».
// Ce module (sans dépendance Node) est importé côté client ET serveur pour
// garder le formulaire, l'API de sauvegarde, le chargeur et l'export cohérents.

// Curseurs 1→5 (chacun a une colonne <clé> et un drapeau <clé>_t « renseigné »).
export const SLIDER_KEYS = [
  // Page 2 – Partie 2 : qualification du son
  'qualite_globale',
  // Page 2 – Partie 3 : descripteurs psychoacoustiques du son (absolus)
  'son_sonie', 'son_hauteur', 'son_rugosite', 'son_force_fluctuation',
  'son_acuite', 'son_tonalite', 'son_asperite', 'son_brillance',
  // Page 3 – Partie 1 : qualification de la lauze (ensemble)
  'lauze_qualite', 'lauze_saine', 'lauze_coherence', 'lauze_homogeneite', 'lauze_confiance',
  // Page 3 – Partie 3 : variation psychoacoustique (constant ↔ variable)
  'var_sonie', 'var_hauteur', 'var_rugosite', 'var_force_fluctuation',
  'var_acuite', 'var_tonalite', 'var_asperite', 'var_brillance',
  // Page 4 – Partie 2a : hypothèse sur la qualité de la pierre
  'fissure', 'alteration', 'heterogeneite', 'texture', 'fragilite', 'adaptation_toiture',
  // Niveau de certitude
  'certitude',
] as const;

// Zones de texte libre.
export const TEXT_KEYS = [
  // Page 2 – Partie 1 : impression globale libre
  'autres_mots', 'association', 'indices_jugement',
  'lauze_son_representatif',
  'ens_description', 'ens_ressemblance', 'ens_sort_du_lot',
  'ens_association', 'ens_indices', 'ens_mots_zones',
  'var_diff_max', 'var_diff_min', 'var_revelateur', 'var_pourquoi',
  'forme_lauze_autre', 'nature_geologique_autre', 'indices_forme',
  'commentaire_final',
] as const;

// Choix uniques (boutons radio).
export const RADIO_KEYS = ['forme_lauze', 'epaisseur', 'nature_geologique'] as const;

// Colonnes JSON (tableaux) : mots entourés et diagnostic.
export const JSON_KEYS = ['mots', 'diagnostic'] as const;

export type SliderKey = typeof SLIDER_KEYS[number];
export type TextKey = typeof TEXT_KEYS[number];
export type RadioKey = typeof RADIO_KEYS[number];
