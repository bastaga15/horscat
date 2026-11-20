/** Logique client du jeu : recherche, partage, statistiques. */

export type IndiceClient = {
	id: string;
	nom: string;
	trouve: boolean;
	distanceKm: number;
	cap: number;
	ecartAltitude: number;
	memeMassif: boolean;
};

/** Minuscules sans accents ni ponctuation : « Col de la Croix-de-Fer » -> « col de la croix de fer ». */
export function normaliser(s: string): string {
	return s
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

const MOTS_VIDES = new Set(['col', 'du', 'de', 'des', 'la', 'le', 'les', 'l', 'd', 'mont', 'cote', 'pas', 'montee', 'a']);

/** Cols dont le nom contient tous les mots tapés (début de mot), les plus pertinents d'abord. */
export function suggestions<T extends { nom: string }>(saisie: string, cols: T[], max = 6): T[] {
	const mots = normaliser(saisie).split(' ').filter(Boolean);
	if (!mots.length) return [];
	return cols
		.map((c) => {
			const motsNom = normaliser(c.nom).split(' ');
			const ok = mots.every((m) => motsNom.some((n) => n.startsWith(m)));
			// bonus quand un mot « significatif » (pas « col », « de »…) commence par la saisie
			const fort = motsNom.some((n) => !MOTS_VIDES.has(n) && n.startsWith(mots[0]));
			return { c, ok, score: (fort ? 0 : 1) * 100 + motsNom.length };
		})
		.filter((x) => x.ok)
		.sort((a, b) => a.score - b.score || a.c.nom.localeCompare(b.c.nom, 'fr'))
		.slice(0, max)
		.map((x) => x.c);
}

const FLECHES = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
export function flecheEmoji(cap: number): string {
	return FLECHES[Math.round((((cap % 360) + 360) % 360) / 45) % 8];
}

/** Carré de proximité : vert trouvé, puis jaune < 50 km, orange < 150 km, rouge au-delà. */
export function carre(i: IndiceClient): string {
	if (i.trouve) return '🟩';
	if (i.distanceKm < 50) return '🟨';
	if (i.distanceKm < 150) return '🟧';
	return '🟥';
}

export function textePartage(numero: number, essais: IndiceClient[], essaisMax: number, nbIndices: number, url: string): string {
	const gagne = essais.some((e) => e.trouve);
	const lignes = essais.map((e) => (e.trouve ? carre(e) : `${carre(e)} ${flecheEmoji(e.cap)} ${e.distanceKm} km`));
	const titre = `HorsCat n°${numero} · ${gagne ? essais.length : 'X'}/${essaisMax}${nbIndices ? ` · 💡${nbIndices}` : ''} 🏔️`;
	return [titre, ...lignes, url].join('\n');
}

/** Ce que le serveur dévoile en fin de partie (voir `revelation` dans lib/server/jeu.ts). */
export type Revelation = { nom: string; massif: string; altitude: number; depart: string; piedAltitude: number; source: string };

// --- Persistance locale (stats, partie en cours) ---------------------------------
export type Bonus = { libelle: string; valeur: string };
export type Partie = { numero: number; essais: IndiceClient[]; bonus: Bonus[]; revelation: Revelation | null };
/** dernierCompte : dernière carte comptée, pour ne jamais compter deux fois (rejouer, recharger). */
export type Stats = {
	jouees: number;
	gagnees: number;
	serie: number;
	meilleureSerie: number;
	dernierGagne: number | null;
	dernierCompte: number | null;
	repartition: number[];
};

const clePartie = (numero: number) => `horscat:partie:${numero}`;
const CLE_STATS = 'horscat:stats';
export const statsVides = (essaisMax: number): Stats => ({
	jouees: 0,
	gagnees: 0,
	serie: 0,
	meilleureSerie: 0,
	dernierGagne: null,
	dernierCompte: null,
	repartition: Array(essaisMax).fill(0)
});

function lire<T>(cle: string): T | null {
	try {
		const v = localStorage.getItem(cle);
		return v ? (JSON.parse(v) as T) : null;
	} catch {
		return null; // navigation privée, stockage bloqué : le jeu marche quand même, sans mémoire
	}
}
function ecrire(cle: string, v: unknown) {
	try {
		localStorage.setItem(cle, JSON.stringify(v));
	} catch {
		/* idem */
	}
}

export function chargerPartie(numero: number): Partie {
	const p = lire<Partie>(clePartie(numero));
	return { numero, essais: p?.essais ?? [], bonus: p?.bonus ?? [], revelation: p?.revelation ?? null };
}
export const sauverPartie = (p: Partie) => ecrire(clePartie(p.numero), p);
export function effacerPartie(numero: number) {
	try {
		localStorage.removeItem(clePartie(numero));
	} catch {
		/* stockage bloqué */
	}
}
export const chargerStats = (essaisMax: number): Stats => ({ ...statsVides(essaisMax), ...lire<Stats>(CLE_STATS) });

/** Met à jour les stats en fin de partie. Pure, pour être testée ; `enregistrerFin` persiste.
 * Une carte déjà comptée (partie rejouée) ne compte pas une seconde fois. */
export function statsApresPartie(s: Stats, numero: number, gagne: boolean, nbEssais: number): Stats {
	if (s.dernierCompte !== null && numero <= s.dernierCompte) return s;
	const serie = gagne ? (s.dernierGagne === numero - 1 ? s.serie + 1 : 1) : 0;
	const repartition = Array.from({ length: Math.max(s.repartition.length, nbEssais) }, (_, i) => s.repartition[i] ?? 0);
	if (gagne) repartition[nbEssais - 1]++;
	return {
		jouees: s.jouees + 1,
		gagnees: s.gagnees + (gagne ? 1 : 0),
		serie,
		meilleureSerie: Math.max(s.meilleureSerie, serie),
		dernierGagne: gagne ? numero : s.dernierGagne,
		dernierCompte: numero,
		repartition
	};
}
/** Seul le col du jour compte dans les stats (pas les archives). */
export function enregistrerFin(essaisMax: number, numero: number, gagne: boolean, nbEssais: number): Stats {
	const s = statsApresPartie(chargerStats(essaisMax), numero, gagne, nbEssais);
	ecrire(CLE_STATS, s);
	return s;
}
