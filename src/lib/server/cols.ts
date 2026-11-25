// Données générées par pipeline/build_cols.py. Côté serveur uniquement : le client ne doit jamais
// recevoir la liste complète avec les profils, sinon la réponse du jour se lit dans le réseau.
import data from '../../../data/cols.json';

export type Col = (typeof data)[number];
export const COLS: Col[] = data;

// Contenus écrits à la main, facultatifs (le jeu marche sans) :
// - recits.json : « Le rétro-pédalage » (histoire) et « Radio-Tour » (anecdote) de chaque col, écrits par le créateur ;
// - clins-doeil.json : les easter eggs du créateur, { "<id>": "texte" }.
const optionnel = import.meta.glob('../../../data/{recits,clins-doeil}.json', { eager: true, import: 'default' });
const lire = <T>(nom: string): T => (Object.entries(optionnel).find(([chemin]) => chemin.endsWith(nom))?.[1] ?? {}) as T;
export const RECITS = lire<Record<string, { histoire?: string; anecdote?: string; lien?: { url: string; texte: string } }>>('/recits.json');
export const CLINS_DOEIL = lire<Record<string, string>>('/clins-doeil.json');

// Vignettes des vidéos YouTube, copiées dans static/videos/<id>.jpg (https://i.ytimg.com/vi/<id>/mqdefault.jpg) :
// servies par le site, le navigateur du joueur ne contacte YouTube que s'il clique.
const VIGNETTES = new Set(Object.keys(import.meta.glob('../../../static/videos/*.jpg')).map((f) => f.split('/').pop()!.replace('.jpg', '')));
export function vignette(url: string): string | null {
	const id = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/.exec(url)?.[1];
	return id && VIGNETTES.has(id) ? `/videos/${id}.jpg` : null;
}
