import { defineParams } from '@sveltejs/kit/params';
import { SOURCES } from '#lib/site.ts';

/** Seuls les liens courts connus (/reddit, /linkedin) existent : toute autre adresse reste une 404. */
export const params = defineParams({
	source: (valeur: string) => ((SOURCES as readonly string[]).includes(valeur) ? valeur : undefined)
});
