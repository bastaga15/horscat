import { error, json } from '@sveltejs/kit';
import { INDICES, colDuNumero, verifierNumero } from '#lib/server/jeu.ts';

/** Indice au choix (`cle` : difficulte, massif, sommet, depart) sur le col n°`numero`. */
export async function POST({ request }) {
	const { numero, cle } = (await request.json().catch(() => null)) ?? {};
	verifierNumero(numero);
	const i = INDICES.find((x) => x.cle === cle);
	if (!i) error(400, 'Indice inconnu.');
	return json({ cle: i.cle, libelle: i.libelle, cout: i.cout, valeur: i.valeur(colDuNumero(numero)) });
}
