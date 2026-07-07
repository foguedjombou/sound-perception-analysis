import expertsConfig from './experts.json';

export interface Expert {
  id: number;
  name: string;
  /** Fichiers .wav (dans public/sounds/) attribués à ce parcours, dans l'ordre d'écoute. */
  sounds: string[];
}

// La liste des experts et les sons attribués sont définis dans experts.json.
// Modifier ce fichier JSON suffit pour changer les sons chargés par expert.
export const EXPERTS: Expert[] = expertsConfig.experts;

export function getExpert(id: number): Expert | undefined {
  return EXPERTS.find(e => e.id === id);
}
