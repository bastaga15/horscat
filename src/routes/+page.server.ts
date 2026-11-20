import { donneesJeu, numeroDuJour } from '#lib/server/jeu.ts';

export const load = () => donneesJeu(numeroDuJour());
