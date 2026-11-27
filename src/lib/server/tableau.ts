/** Requêtes du tableau de bord (page /stats). Lecture seule sur la table `evenements`. */
import { dev } from '$app/env';
import { remplirJours, tranchesSeries, type Tableau } from '#lib/tableau.ts';
import { INDICES, colDuNumero, dateParis } from './jeu.ts';
import { sql } from './stats.ts';

/** Périodes proposées : clé de l'adresse (?periode=) -> nombre de jours (0 = tout). */
export const PERIODES: Record<string, number> = { jour: 1, semaine: 7, mois: 30, tout: 0 };

const LIBELLES = Object.fromEntries(INDICES.map((i) => [i.cle, i.libelle]));
const TOUT = 36_500; // jours : plus que l'âge du site
// 2026-11-25 : stats remises à zéro à la demande du créateur. Les événements d'avant (tests entre amis, calendrier décalé) restent en base mais ne comptent plus.
const DEPUIS = '2026-11-26T00:00:00+01:00';

export async function lireTableau(periode: number): Promise<Tableau | null> {
	if (!sql) return dev ? apercu(periode) : null;
	const jours = periode || TOUT;
	// « sur la période » : les `jours` derniers jours glissants, écrit en toutes lettres dans chaque requête (pas de fragments SQL imbriqués)
	const [[t], victoires, indices, origines, appareils, pays, series, parJour, parEtape] = await Promise.all([
		sql`SELECT
			count(*) FILTER (WHERE type = 'visite')::int AS visites,
			count(*) FILTER (WHERE type = 'visite' AND page = 'jeu')::int AS "visitesJeu",
			count(*) FILTER (WHERE type = 'debut')::int AS debuts,
			count(*) FILTER (WHERE type = 'fin' AND mode = 'facile')::int AS "finsFacile",
			count(*) FILTER (WHERE type = 'fin')::int AS fins,
			count(*) FILTER (WHERE type = 'fin' AND trouve)::int AS trouves,
			count(*) FILTER (WHERE type = 'fin' AND NOT trouve AND essais < CASE WHEN mode = 'facile' THEN 2 ELSE 3 END)::int AS abandons,
			count(*) FILTER (WHERE type = 'partage')::int AS partages,
			count(*) FILTER (WHERE type = 'fin' AND cardinality(indices) > 0)::int AS "finsAvecIndice",
			percentile_cont(0.5) WITHIN GROUP (ORDER BY duree_s) FILTER (WHERE type = 'fin' AND essais > 0) AS "dureeMediane",
			percentile_cont(0.5) WITHIN GROUP (ORDER BY duree_s) FILTER (WHERE type = 'fin' AND essais > 0 AND mode = 'classique') AS "dureeClassique",
			percentile_cont(0.5) WITHIN GROUP (ORDER BY duree_s) FILTER (WHERE type = 'fin' AND essais > 0 AND mode = 'facile') AS "dureeFacile"
			FROM evenements WHERE recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz`,
		sql`SELECT essais, count(*)::int AS n FROM evenements WHERE type = 'fin' AND trouve AND essais BETWEEN 1 AND 3 AND recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz GROUP BY essais`,
		sql`SELECT indice AS nom, count(*)::int AS n FROM evenements, unnest(indices) AS indice WHERE type = 'fin' AND recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz GROUP BY 1 ORDER BY 2 DESC`,
		sql`SELECT coalesce(origine, '(direct)') AS nom, count(*)::int AS n FROM evenements WHERE type = 'visite' AND page = 'jeu' AND recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz GROUP BY 1 ORDER BY 2 DESC LIMIT 8`,
		sql`SELECT coalesce(appareil, 'inconnu') AS nom, count(*)::int AS n FROM evenements WHERE type = 'visite' AND page = 'jeu' AND recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz GROUP BY 1 ORDER BY 2 DESC`,
		sql`SELECT coalesce(pays, 'inconnu') AS nom, count(*)::int AS n FROM evenements WHERE type = 'visite' AND page = 'jeu' AND recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz GROUP BY 1 ORDER BY 2 DESC LIMIT 6`,
		sql`SELECT serie, count(*)::int AS n FROM evenements WHERE type = 'fin' AND du_jour AND rejouee IS NOT TRUE AND serie IS NOT NULL AND recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz GROUP BY serie`,
		sql`SELECT to_char(recu AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD') AS jour,
			count(*) FILTER (WHERE type = 'visite' AND page = 'jeu')::int AS visites,
			count(*) FILTER (WHERE type = 'debut')::int AS debuts,
			count(*) FILTER (WHERE type = 'fin')::int AS fins
			FROM evenements WHERE recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz GROUP BY 1`,
		sql`SELECT numero, count(*) FILTER (WHERE type = 'debut')::int AS debuts, count(*) FILTER (WHERE type = 'fin')::int AS fins,
			count(*) FILTER (WHERE type = 'fin' AND trouve)::int AS trouves,
			percentile_cont(0.5) WITHIN GROUP (ORDER BY duree_s) FILTER (WHERE type = 'fin' AND essais > 0) AS duree,
			avg(cardinality(indices)) FILTER (WHERE type = 'fin')::float AS indices
			FROM evenements WHERE type IN ('debut', 'fin') AND mode = 'classique' AND numero IS NOT NULL AND recu > now() - (${jours}::int * interval '1 day') AND recu >= ${DEPUIS}::timestamptz
			GROUP BY numero ORDER BY numero DESC LIMIT 40`
	]);

	const aujourdhui = dateParis(new Date());
	const nbJours = Math.min(periode || 60, 60); // le graphique ne dépasse pas 60 jours
	return {
		periode,
		totaux: t as Tableau['totaux'],
		victoires: [1, 2, 3].map((e) => victoires.find((v) => v.essais === e)?.n ?? 0) as Tableau['victoires'],
		indices: indices.map((i) => ({ nom: LIBELLES[i.nom] ?? i.nom, n: i.n })),
		origines: origines as Tableau['origines'],
		appareils: appareils as Tableau['appareils'],
		pays: pays as Tableau['pays'],
		series: tranchesSeries(series as { serie: number; n: number }[]),
		parJour: remplirJours(parJour as Tableau['parJour'], aujourdhui, nbJours),
		parEtape: (parEtape as { numero: number }[]).map((e) => ({ ...(e as object), nom: colDuNumero(e.numero)?.nom ?? '?', niveau: colDuNumero(e.numero)?.difficulte ?? 0 })) as Tableau['parEtape']
	};
}

/** Aperçu fictif pour travailler la page en local, sans base. Jamais servi en ligne. */
function apercu(periode: number): Tableau {
	const jours = Math.min(periode || 30, 30);
	const parJour = Array.from({ length: jours }, (_, i) => {
		const visites = 20 + ((i * 37) % 55) + i * 2;
		return { jour: new Date(Date.UTC(2026, 10, 21 - (jours - 1 - i))).toISOString().slice(0, 10), visites, debuts: Math.round(visites * 0.62), fins: Math.round(visites * 0.5) };
	});
	return {
		periode,
		totaux: { visites: 1240, visitesJeu: 1100, debuts: 690, finsFacile: 95, fins: 560, trouves: 430, abandons: 85, partages: 190, finsAvecIndice: 240, dureeMediane: 148, dureeClassique: 171, dureeFacile: 52 },
		victoires: [58, 210, 162],
		indices: [{ nom: 'Massif', n: 160 }, { nom: 'Difficulté', n: 120 }, { nom: 'Altitude', n: 84 }, { nom: 'Départ', n: 31 }],
		origines: [{ nom: '(direct)', n: 420 }, { nom: 'l.instagram.com', n: 260 }, { nom: 'wa.me', n: 210 }, { nom: 'x.com', n: 90 }, { nom: 'google.com', n: 60 }],
		appareils: [{ nom: 'mobile', n: 790 }, { nom: 'ordinateur', n: 310 }],
		pays: [{ nom: 'FR', n: 1010 }, { nom: 'BE', n: 40 }, { nom: 'CH', n: 28 }, { nom: 'US', n: 12 }],
		series: [{ nom: '0', n: 70 }, { nom: '1', n: 95 }, { nom: '2', n: 60 }, { nom: '3', n: 41 }, { nom: '4 à 6', n: 52 }, { nom: '7 et plus', n: 18 }],
		parJour,
		parEtape: [28, 27, 26, 25, 24].map((numero, i) => ({ numero, nom: colDuNumero(((numero - 1) % 5) + 1).nom, niveau: (numero % 3) + 1, debuts: 40 - i * 5, fins: 31 - i * 4, trouves: 24 - i * 3, duree: 160 - i * 12, indices: 0.9 - i * 0.1 }))
	};
}
