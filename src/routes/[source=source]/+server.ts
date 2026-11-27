import { redirect } from '@sveltejs/kit';

/** Lien court d'une source (horscat.fr/reddit) : renvoie au jeu en gardant le nom de la source, que la page lit puis efface de l'adresse.
 * Pas de cookie : c'est le seul moyen de savoir d'où vient un clic quand l'application d'origine n'envoie pas de référent. */
export const GET = ({ params }) => redirect(302, `/?o=${params.source}`);
