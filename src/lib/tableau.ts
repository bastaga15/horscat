/** Tableau de bord des statistiques (page /stats, réservée au créateur) : types et petits calculs purs.
 * Les requêtes SQL sont dans lib/server/tableau.ts. */

export type Totaux = {
	visites: number; // toutes pages
	visitesJeu: number; // pages de jeu (étape du jour et étapes précédentes)
	debuts: number;
	finsFacile: number; // parties finies en gruppetto, y compris celles commencées en classique
	fins: number;
	trouves: number;
	abandons: number; // voiture-balai : fin sans avoir épuisé les essais
	partages: number;
	finsAvecIndice: number;
	dureeMediane: number | null; // secondes, parties jouées (pas les abandons immédiats)
	dureeClassique: number | null;
	dureeFacile: number | null;
};

export type Barre = { nom: string; n: number };

export type Tableau = {
	/** Période demandée : 1, 7, 30 ou 0 pour tout */
	periode: number;
	totaux: Totaux;
	/** victoires par nombre d'essais : index 0 = en 1 essai */
	victoires: [number, number, number];
	indices: Barre[];
	origines: Barre[];
	appareils: Barre[];
	pays: Barre[];
	series: Barre[];
	parJour: { jour: string; visites: number; debuts: number; fins: number }[];
	parEtape: { numero: number; nom: string; niveau: number; debuts: number; fins: number; trouves: number; duree: number | null; indices: number | null }[];
};

/** Séries de victoires regroupées en tranches lisibles : 0 (série perdue), 1, 2, 3, 4 à 6, 7 et plus. */
export function tranchesSeries(lignes: { serie: number; n: number }[]): Barre[] {
	const tranches: Barre[] = ['0', '1', '2', '3', '4 à 6', '7 et plus'].map((nom) => ({ nom, n: 0 }));
	for (const { serie, n } of lignes) tranches[serie <= 3 ? serie : serie <= 6 ? 4 : 5].n += n;
	return tranches;
}

/** Une ligne par jour de `n` jours se terminant à `fin` (AAAA-MM-JJ), les jours sans événement à zéro. */
export function remplirJours(
	lignes: { jour: string; visites: number; debuts: number; fins: number }[],
	fin: string,
	n: number
): Tableau['parJour'] {
	const par = new Map(lignes.map((l) => [l.jour, l]));
	const [a, m, j] = fin.split('-').map(Number);
	return Array.from({ length: n }, (_, i) => {
		const jour = new Date(Date.UTC(a, m - 1, j - (n - 1 - i))).toISOString().slice(0, 10);
		return par.get(jour) ?? { jour, visites: 0, debuts: 0, fins: 0 };
	});
}

/** « 1 min 05 », « 48 s », « 1 h 12 » : une durée lisible. */
export function duree(s: number | null): string {
	if (s === null) return 'n/a';
	if (s < 60) return `${Math.round(s)} s`;
	if (s < 3600) return `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')}`;
	return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
}

/** Part en pourcentage, « n/a » si le total est nul. */
export const pourcent = (n: number, total: number) => (total > 0 ? `${Math.round((100 * n) / total)} %` : 'n/a');
