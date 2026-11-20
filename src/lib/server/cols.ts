// Données générées par pipeline/build_cols.py. Côté serveur uniquement : le client ne doit jamais
// recevoir la liste complète avec les profils, sinon la réponse du jour se lit dans le réseau.
import data from '../../../data/cols.json';

export type Col = (typeof data)[number];
export const COLS: Col[] = data;
