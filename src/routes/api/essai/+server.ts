import { error, json } from '@sveltejs/kit';
import { COLS } from '#lib/server/cols.ts';
import { ESSAIS_MAX, colDuNumero, indice, numeroDuJour, revelation } from '#lib/server/jeu.ts';

/** Corrige un essai. Sans état : le client envoie le rang de son essai ; au 6e (ou s'il trouve) on révèle le col.
 * Annoncer rang=6 d'emblée revient à abandonner, comme dans tout jeu de ce genre : c'est accepté. */
export async function POST({ request }) {
	const corps = await request.json().catch(() => null);
	const { numero, id, rang } = corps ?? {};
	if (!Number.isInteger(numero) || typeof id !== 'string' || !Number.isInteger(rang) || rang < 1 || rang > ESSAIS_MAX) {
		error(400, 'Essai invalide.');
	}
	if (numero !== numeroDuJour()) error(409, 'Le col du jour a changé : recharge la page.');
	const propose = COLS.find((c) => c.id === id);
	if (!propose) error(400, 'Col inconnu.');

	const cible = colDuNumero(numero);
	const i = indice(propose, cible);
	return json({ indice: i, revelation: i.trouve || rang >= ESSAIS_MAX ? revelation(cible) : null });
}
