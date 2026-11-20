import { COLS } from '#lib/server/cols.ts';

// le labo envoie tous les profils au client : fermé hors développement (voir +layout.server.ts)
export const load = () => ({
	cols: COLS.map(({ id, nom, massif, altitude, versant, profil }) => ({ id, nom, massif, altitude, versant, profil }))
});
