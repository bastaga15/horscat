import { json } from '@sveltejs/kit';
import { colDuNumero, revelation, verifierNumero } from '#lib/server/jeu.ts';

/** Abandon : révèle le col du jour (la partie compte comme perdue côté client). */
export async function POST({ request }) {
	const { numero } = (await request.json().catch(() => null)) ?? {};
	return json({ revelation: revelation(colDuNumero(verifierNumero(numero))) });
}
