import { ESSAIS_FACILE, ESSAIS_MAX, dateDuNumero, niveauDuNumero, numeroDuJour } from '#lib/server/jeu.ts';

export const load = () => {
	const jour = numeroDuJour();
	return {
		jour,
		essaisMax: ESSAIS_MAX,
		essaisFacile: ESSAIS_FACILE,
		cartes: Array.from({ length: jour }, (_, i) => jour - i).map((numero) => ({ numero, date: dateDuNumero(numero), niveau: niveauDuNumero(numero) }))
	};
};
