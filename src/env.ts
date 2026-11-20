import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: {
		description: 'Postgres (Neon, relié au projet Vercel) : statistiques de jeu anonymes. Facultatif : sans elle, les événements sont ignorés.',
		schema: (v) => v || undefined
	},
	STATS_MOT_DE_PASSE: {
		description: 'Mot de passe de la page /stats (tableau de bord du créateur). Sans lui, la page répond 404 en ligne.',
		schema: (v) => v || undefined
	}
});
