import { COLS } from '#lib/server/cols.ts';

// shortcut: le labo envoie tous les profils au client (pratique pour comparer), à retirer ou protéger avant le lancement public
export const load = () => ({
	cols: COLS.map(({ id, nom, massif, altitude, versant, profil }) => ({ id, nom, massif, altitude, versant, profil }))
});
