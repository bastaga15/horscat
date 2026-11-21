import { error } from '@sveltejs/kit';
import { enregistrer, estRobot, lireEvenement } from '#lib/server/stats.ts';

/** Statistique anonyme de jeu. Répond toujours vite et sans contenu : une panne de la base ne doit jamais gêner le jeu.
 * Le pays vient de l'en-tête de Vercel ; l'adresse IP n'est ni lue ni stockée ; le navigateur sert seulement à écarter les robots.
 * shortcut: pas de limite de débit, un script peut gonfler les chiffres ; ajouter un plafond par IP (sans la stocker) si ça arrive. */
export const POST = async ({ request }) => {
	const e = lireEvenement(await request.json().catch(() => null), undefined, request.headers.get('x-vercel-ip-country'));
	if (!e) error(400, 'Événement invalide.');
	if (estRobot(request.headers.get('user-agent'))) return new Response(null, { status: 204, headers: { 'x-stats': 'robot' } });
	let etat = 'erreur';
	try {
		etat = await enregistrer(e);
	} catch (err) {
		console.error('stats : enregistrement impossible', err);
	}
	// le jeu ignore la réponse ; l'en-tête permet de vérifier depuis l'extérieur que la base reçoit bien (ok, sans-base, erreur)
	return new Response(null, { status: 204, headers: { 'x-stats': etat } });
};
