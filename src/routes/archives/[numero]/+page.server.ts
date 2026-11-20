import { error } from '@sveltejs/kit';
import { donneesJeu, numeroDuJour } from '#lib/server/jeu.ts';

export const load = ({ params }) => {
	const n = Number(params.numero);
	if (!Number.isInteger(n) || n < 1 || n > numeroDuJour()) error(404, "Ce col n'existe pas (encore).");
	return donneesJeu(n);
};
