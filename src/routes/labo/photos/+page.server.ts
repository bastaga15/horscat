import { COLS } from '#lib/server/cols.ts';

// shortcut: outil interne (choix des photos) ; à retirer ou protéger avant le lancement public, comme /labo
type Candidate = { fichier: string; url: string; page: string; auteur: string; licence: string; labels: string; note: number; largeur: number; hauteur: number };
const fichiers = import.meta.glob('../../../../data/photos-candidats.json', { eager: true, import: 'default' });
const CANDIDATES = (Object.values(fichiers)[0] ?? {}) as Record<string, Candidate[]>;

export const load = () => ({
	cols: COLS.map((c) => ({ id: c.id, nom: c.nom, retenue: c.photo?.url ?? null, candidates: CANDIDATES[c.id] ?? [] }))
});
