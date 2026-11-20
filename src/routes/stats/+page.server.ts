import { PERIODES, lireTableau } from '#lib/server/tableau.ts';

export const load = async ({ url, setHeaders }) => {
	const demande = url.searchParams.get('periode') ?? '';
	const cle = demande in PERIODES ? demande : 'semaine';
	setHeaders({ 'cache-control': 'no-store' }); // chiffres frais, jamais mis en cache
	try {
		return { cle, tableau: await lireTableau(PERIODES[cle]), erreur: false };
	} catch (e) {
		console.error('stats : lecture impossible', e);
		return { cle, tableau: null, erreur: true };
	}
};
