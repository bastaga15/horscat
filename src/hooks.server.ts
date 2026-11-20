import { error } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { timingSafeEqual } from 'node:crypto';
import { dev } from '$app/env';
import { STATS_MOT_DE_PASSE } from '$app/env/private';

const egal = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** /stats (tableau de bord) : mot de passe en authentification HTTP Basic, le navigateur le demande et le retient.
 * Sans STATS_MOT_DE_PASSE, la page n'existe pas en ligne (404) ; en développement elle s'ouvre librement.
 * shortcut: pas de limite d'essais de mot de passe ; en prendre un long et aléatoire, ou ajouter un plafond si le site devient visé. */
export const handle: Handle = ({ event, resolve }) => {
	if (/^\/stats(\/|$)/.test(event.url.pathname)) {
		if (!STATS_MOT_DE_PASSE) {
			if (!dev) error(404, 'Page introuvable');
		} else {
			const saisi = Buffer.from((event.request.headers.get('authorization') ?? '').replace(/^Basic /i, ''), 'base64').toString();
			if (!egal(saisi.slice(saisi.indexOf(':') + 1), STATS_MOT_DE_PASSE)) {
				return new Response('Mot de passe requis.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="HorsCat", charset="UTF-8"' } });
			}
		}
	}
	return resolve(event);
};
