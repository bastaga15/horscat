import { error } from '@sveltejs/kit';
import { enregistrer, lireEvenement } from '#lib/server/stats.ts';

/** Statistique anonyme de jeu. Répond toujours vite et sans contenu : une panne de la base ne doit jamais gêner le jeu.
 * Le pays vient de l'en-tête de Vercel ; l'adresse IP n'est ni lue ni stockée.
 * shortcut: pas de limite de débit, un script peut gonfler les chiffres ; ajouter un plafond par IP (sans la stocker) si ça arrive. */
export const POST = async ({ request }) => {
	const e = lireEvenement(await request.json().catch(() => null), undefined, request.headers.get('x-vercel-ip-country'));
	if (!e) error(400, 'Événement invalide.');
	try {
		await enregistrer(e);
	} catch (err) {
		console.error('stats : enregistrement impossible', err);
	}
	return new Response(null, { status: 204 });
};
