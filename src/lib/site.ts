/** Liens courts de partage (horscat.fr/reddit) : la source arrive dans les stats sans paramètre visible dans le lien partagé. Pour en ajouter, compléter cette liste. */
export const SOURCES = ['reddit', 'linkedin'] as const;

/** Adresse publique du site : sert aux balises canoniques et au sitemap (jamais l'origine de la requête, qui change sur les aperçus Vercel). */
export const SITE = 'https://www.horscat.fr'; // domaine principal sur Vercel : horscat.fr y redirige
