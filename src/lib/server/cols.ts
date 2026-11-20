// Données générées par pipeline/build_cols.py. Côté serveur uniquement : le client ne doit jamais
// recevoir la liste complète avec les profils, sinon la réponse du jour se lit dans le réseau.
import data from '../../../data/cols.json';

export type Col = (typeof data)[number];
export const COLS: Col[] = data;

// Contenus écrits à la main, facultatifs (le jeu marche sans) :
// - recits.json : anecdotes vérifiées sur Wikipédia ;
// - clins-doeil.json : les easter eggs du créateur, { "<id>": "texte" }.
const optionnel = import.meta.glob('../../../data/{recits,clins-doeil}.json', { eager: true, import: 'default' });
const lire = <T>(nom: string): T => (Object.entries(optionnel).find(([chemin]) => chemin.endsWith(nom))?.[1] ?? {}) as T;
export const RECITS = lire<Record<string, { anecdote: string; extrait?: string }>>('/recits.json');
export const CLINS_DOEIL = lire<Record<string, string>>('/clins-doeil.json');
