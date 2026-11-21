/** Statistiques de jeu anonymes : un événement = une ligne, sans identifiant, sans cookie, sans adresse IP.
 * On mesure les visites, la série, la durée, les indices et les partages avec des valeurs calculées par le navigateur,
 * jamais en suivant une personne d'un jour à l'autre. */
import { neon } from '@neondatabase/serverless';
import { DATABASE_URL } from '$app/env/private';
import { INDICES, numeroDuJour } from './jeu.ts';

export type Evenement = {
	type: 'visite' | 'debut' | 'fin' | 'partage';
	numero: number | null;
	du_jour: boolean | null;
	mode: 'classique' | 'facile' | null;
	trouve: boolean | null;
	essais: number | null;
	indices: string[] | null;
	duree_s: number | null;
	serie: number | null;
	rejouee: boolean | null;
	/** visite : page ouverte, site d'où l'on vient (nom de domaine seulement), type d'appareil, pays */
	page: 'jeu' | 'etapes' | 'mentions' | null;
	origine: string | null;
	appareil: 'mobile' | 'ordinateur' | null;
	pays: string | null;
};

const CLES = new Set(INDICES.map((i) => i.cle));
const entier = (v: unknown, min: number, max: number) => (Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : null);
const booleen = (v: unknown) => (typeof v === 'boolean' ? v : null);

/** Valide un événement envoyé par le navigateur (frontière de confiance) ; null s'il est invalide.
 * `pays` vient de l'en-tête de Vercel (code à 2 lettres), jamais du navigateur. */
export function lireEvenement(corps: unknown, jour = numeroDuJour(), pays: string | null = null): Evenement | null {
	if (!corps || typeof corps !== 'object') return null;
	const c = corps as Record<string, unknown>;
	if (c.type !== 'visite' && c.type !== 'debut' && c.type !== 'fin' && c.type !== 'partage') return null;
	const visite = c.type === 'visite';
	if (!visite && c.mode !== 'classique' && c.mode !== 'facile') return null;
	const numero = entier(c.numero, 1, jour);
	if (!visite && numero === null) return null;
	const page = c.page === 'jeu' || c.page === 'etapes' || c.page === 'mentions' ? c.page : null;
	if (visite && !page) return null;
	const indices = Array.isArray(c.indices) ? [...new Set(c.indices)].filter((i): i is string => typeof i === 'string' && CLES.has(i)) : null;
	return {
		type: c.type,
		numero,
		du_jour: numero === null ? null : numero === jour, // calculé ici : le navigateur ne décide pas de ce qui compte
		mode: visite ? null : (c.mode as 'classique' | 'facile'),
		trouve: booleen(c.trouve),
		essais: entier(c.essais, 0, 3),
		indices,
		duree_s: Number.isFinite(c.duree_s) ? Math.min(86_400, Math.max(0, Math.round(c.duree_s as number))) : null,
		serie: entier(c.serie, 0, 100_000),
		rejouee: booleen(c.rejouee),
		page: visite ? page : null,
		origine: visite && typeof c.origine === 'string' && /^[a-z0-9.-]{1,80}$/.test(c.origine) ? c.origine : null,
		appareil: visite && (c.appareil === 'mobile' || c.appareil === 'ordinateur') ? c.appareil : null,
		pays: visite && pays && /^[A-Z]{2}$/.test(pays) ? pays : null
	};
}

/** Robots connus (aperçus de liens, captures, moteurs, scripts) : leurs visites ne comptent pas. Le navigateur est lu pour ça, jamais stocké.
 * shortcut: simple liste de mots, un robot discret passe ; compléter si des visites étranges reviennent. */
export const estRobot = (ua: string | null) => !ua || /bot|crawl|spider|slurp|headless|lighthouse|preview|vercel|monitor|curl|wget|python|axios|node-fetch|go-http/i.test(ua);

export const sql = DATABASE_URL ? neon(DATABASE_URL) : null;
// table créée au premier événement de chaque démarrage du serveur : pas d'outil de migration pour une seule table
let pret: Promise<unknown> | null = null;
const creerTable = () =>
	sql!`CREATE TABLE IF NOT EXISTS evenements (
		id bigserial PRIMARY KEY,
		recu timestamptz NOT NULL DEFAULT now(),
		type text NOT NULL,
		numero int,
		du_jour boolean,
		mode text,
		trouve boolean,
		essais smallint,
		indices text[],
		duree_s int,
		serie int,
		rejouee boolean,
		page text,
		origine text,
		appareil text,
		pays text
	)`;

/** Enregistre l'événement ; sans base (développement local), ne fait rien et le dit. */
export async function enregistrer(e: Evenement): Promise<'ok' | 'sans-base'> {
	if (!sql) return 'sans-base';
	pret ??= creerTable().catch((err) => {
		pret = null;
		throw err;
	});
	await pret;
	await sql`INSERT INTO evenements (type, numero, du_jour, mode, trouve, essais, indices, duree_s, serie, rejouee, page, origine, appareil, pays)
		VALUES (${e.type}, ${e.numero}, ${e.du_jour}, ${e.mode}, ${e.trouve}, ${e.essais}, ${e.indices}, ${e.duree_s}, ${e.serie}, ${e.rejouee}, ${e.page}, ${e.origine}, ${e.appareil}, ${e.pays})`;
	return 'ok';
}
