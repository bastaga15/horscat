import { dev } from '$app/env';
import { error } from '@sveltejs/kit';

// Le labo envoie toutes les réponses au client : il n'existe qu'en local (npm run dev), jamais en ligne.
export const load = () => {
	if (!dev) error(404, 'Page introuvable');
};
