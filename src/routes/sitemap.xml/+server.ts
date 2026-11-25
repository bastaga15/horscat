import { SITE } from '#lib/site.ts';

// Seules les pages à indexer : l'accueil (le col du jour), la liste des étapes, la présentation, les mentions.
// Les pages /archives/N sont en noindex (presque identiques entre elles), donc absentes d'ici.
const PAGES = ['/', '/archives', '/a-propos', '/mentions-legales'];

export const GET = () =>
	new Response(
		`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `\t<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`,
		{ headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } }
	);
