import { error, json } from '@sveltejs/kit';
import { INDICES, colDuNumero, verifierNumero } from '#lib/server/jeu.ts';

/** Indice n°`rang` (1 = le plus vague) sur le col du jour. */
export async function POST({ request }) {
	const { numero, rang } = (await request.json().catch(() => null)) ?? {};
	verifierNumero(numero);
	if (!Number.isInteger(rang) || rang < 1 || rang > INDICES.length) error(400, 'Indice inconnu.');
	const { libelle, valeur } = INDICES[rang - 1];
	return json({ libelle, valeur: valeur(colDuNumero(numero)) });
}
