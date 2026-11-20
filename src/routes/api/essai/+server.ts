import { error, json } from '@sveltejs/kit';
import { COLS } from '#lib/server/cols.ts';
import { ESSAIS_FACILE, ESSAIS_MAX, colDuNumero, indice, revelation, verifierNumero } from '#lib/server/jeu.ts';

/** Corrige un essai. Sans état : le client envoie le rang de son essai ; au dernier (ou s'il trouve) on révèle le col.
 * Annoncer le dernier rang d'emblée revient à abandonner : c'est accepté. */
export async function POST({ request }) {
	const { numero, id, rang, mode } = (await request.json().catch(() => null)) ?? {};
	verifierNumero(numero);
	const max = mode === 'facile' ? ESSAIS_FACILE : ESSAIS_MAX;
	if (typeof id !== 'string' || !Number.isInteger(rang) || rang < 1 || rang > max) error(400, 'Essai invalide.');
	const propose = COLS.find((c) => c.id === id);
	if (!propose) error(400, 'Col inconnu.');

	const cible = colDuNumero(numero);
	const i = indice(propose, cible);
	return json({ indice: i, revelation: i.trouve || rang >= max ? revelation(cible) : null });
}
