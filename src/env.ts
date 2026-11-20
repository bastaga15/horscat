import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: {
		description: 'Postgres (Neon, relié au projet Vercel) : statistiques de jeu anonymes. Facultatif : sans elle, les événements sont ignorés.',
		schema: (v) => v || undefined
	}
});
