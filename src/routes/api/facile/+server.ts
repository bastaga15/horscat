import { json } from '@sveltejs/kit';
import { choixFacile, colDuNumero, verifierNumero } from '#lib/server/jeu.ts';

/** Mode facile : le massif et 4 propositions (dont la bonne). Servi à la demande, pas dans la page,
 * pour que le mode classique ne donne pas la liste des 4 candidats à qui lit les données. */
export async function POST({ request }) {
	const { numero } = (await request.json().catch(() => null)) ?? {};
	const n = verifierNumero(numero);
	return json({ massif: colDuNumero(n).massif, choix: choixFacile(n) });
}
