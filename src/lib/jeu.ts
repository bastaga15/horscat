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

export type Suggestion<T> = { col: T; parMassif: boolean };

/** Cols correspondant à la saisie, par ordre de pertinence :
 *  0. un mot significatif du nom commence par la saisie (« galib » -> Galibier)
 *  1. tous les mots tapés commencent un mot du nom (y compris « col », « de »…)
 *  2. le nom contient la saisie n'importe où (« lomb » -> Colombière)
 *  3. le massif commence par la saisie (« alp » -> tous les cols des Alpes), signalé par `parMassif`. */
export function suggestions<T extends { nom: string; massif?: string }>(saisie: string, cols: T[], max = 40): Suggestion<T>[] {
	const q = normaliser(saisie);
	const mots = q.split(' ').filter(Boolean);
	if (!mots.length) return [];
	const debutDeMot = (texte: string, sauf = new Set<string>()) =>
		mots.every((m) => normaliser(texte).split(' ').some((n) => !sauf.has(n) && n.startsWith(m)));
	return cols
		.map((col) => {
			const nom = normaliser(col.nom);
			const rang = debutDeMot(col.nom, MOTS_VIDES)
				? 0
				: debutDeMot(col.nom)
					? 1
					: nom.includes(q)
						? 2
						: col.massif && debutDeMot(col.massif)
							? 3
							: -1;
			return { col, rang, mots: nom.split(' ').length };
		})
		.filter((x) => x.rang >= 0)
		.sort((a, b) => a.rang - b.rang || (a.rang < 2 ? a.mots - b.mots : 0) || a.col.nom.localeCompare(b.col.nom, 'fr'))
		.slice(0, max)
		.map((x) => ({ col: x.col, parMassif: x.rang === 3 }));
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

export type Mode = 'classique' | 'facile';

/** Points selon l'essai gagnant (1er, 2e, 3e), moins le coût des indices pris ; 0 si raté. */
export const POINTS_ESSAI: Record<Mode, number[]> = { classique: [100, 70, 40], facile: [30, 15] };
export const POINTS_MIN = 5;

export function points(mode: Mode, essais: IndiceClient[], bonus: Bonus[]): number {
	const rang = essais.findIndex((e) => e.trouve);
	if (rang < 0) return 0;
	return Math.max(POINTS_MIN, POINTS_ESSAI[mode][rang] - bonus.reduce((s, b) => s + b.cout, 0));
}

/** Ce que rapporterait une bonne réponse au prochain essai. */
export function pointsEnJeu(mode: Mode, essais: IndiceClient[], bonus: Bonus[]): number {
	const base = POINTS_ESSAI[mode][essais.length] ?? 0;
	return Math.max(POINTS_MIN, base - bonus.reduce((s, b) => s + b.cout, 0));
}

export function textePartage(p: { numero: number; mode: Mode; essais: IndiceClient[]; essaisMax: number; bonus: Bonus[]; url: string }): string {
	const gagne = p.essais.some((e) => e.trouve);
	const lignes = p.essais.map((e) => (e.trouve ? carre(e) : `${carre(e)} ${flecheEmoji(e.cap)} ${e.distanceKm} km`));
	const titre = [
		`HorsCat étape ${p.numero}${p.mode === 'facile' ? ' (gruppetto)' : ''}`,
		`${gagne ? p.essais.length : 'X'}/${p.essaisMax}`,
		...(p.bonus.length ? [`💡${p.bonus.length}`] : []),
		`${points(p.mode, p.essais, p.bonus)} pts 🏔️`
	].join(' · ');
	return [titre, ...lignes, p.url].join('\n');
}

/** Ce que le serveur dévoile en fin de partie (voir `revelation` dans lib/server/jeu.ts). */
export type Photo = { url: string; page: string; auteur: string; licence: string };
export type Revelation = {
	nom: string;
	massif: string;
	altitude: number;
	depart: string;
	categorie: string;
	piedAltitude: number;
	source: string;
	photo: Photo | null;
	histoire: string | null;
	anecdote: string | null;
	lien: { url: string; texte: string; image: string | null } | null; // lien externe choisi par le créateur (ex. résumé vidéo d'une étape), avec sa vignette si c'est une vidéo YouTube
	clinDoeil: string | null;
};

import { SOURCES } from '#lib/site.ts';

/** Source d'un lien court : /reddit renvoie vers /?o=reddit. Seules les sources connues passent, le reste est ignoré. */
export function sourceDuLien(recherche: string): string | undefined {
	const o = new URLSearchParams(recherche).get('o') ?? '';
	return (SOURCES as readonly string[]).includes(o) ? o : undefined;
}

// --- Persistance locale (stats, partie en cours) ---------------------------------
export type Bonus = { cle: string; libelle: string; valeur: string; cout: number };
export type Partie = { numero: number; mode: Mode; essais: IndiceClient[]; bonus: Bonus[]; revelation: Revelation | null };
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

const clePartie = (numero: number, mode: Mode = 'classique') => `horscat:partie:${numero}${mode === 'facile' ? ':facile' : ''}`;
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

export function chargerPartie(numero: number, mode: Mode = 'classique'): Partie {
	const p = lire<Partie>(clePartie(numero, mode));
	// une ancienne sauvegarde sans `cle` d'indice est ignorée (format d'avant les indices au choix)
	const bonus = (p?.bonus ?? []).filter((b) => b.cle);
	return { numero, mode, essais: p?.essais ?? [], bonus, revelation: p?.revelation ?? null };
}
export const sauverPartie = (p: Partie) => ecrire(clePartie(p.numero, p.mode), p);
/** Passer en gruppetto au milieu d'une partie classique, c'est la même partie : elle a déjà été comptée à son début (stats du créateur). */
export const suiteDuClassique = (mode: Mode, classique: Partie) =>
	mode === 'facile' && !classique.revelation && (classique.essais.length > 0 || classique.bonus.length > 0);
export function effacerPartie(numero: number, mode: Mode = 'classique') {
	try {
		localStorage.removeItem(clePartie(numero, mode));
	} catch {
		/* stockage bloqué */
	}
}
export const chargerStats = (essaisMax: number): Stats => ({ ...statsVides(essaisMax), ...lire<Stats>(CLE_STATS) });

/** 2026-11-25 : remise à zéro des stats des joueurs (calendrier décalé de 3 jours, premiers tests entre amis).
 * Une fois par navigateur : stats effacées, ainsi que les parties des étapes 9 et suivantes, jouées avant le décalage
 * (elles redeviennent étapes du jour du 26 au 28/11). Les stats ne comptent qu'à partir de l'étape 9 (26/11). */
export const PREMIERE_ETAPE_COMPTEE = 9;
const CLE_REMISE = 'horscat:remise-a-zero:2026-11-26';
export function remettreAZero() {
	try {
		if (localStorage.getItem(CLE_REMISE)) return;
		const aEffacer = [CLE_STATS];
		for (let i = 0; i < localStorage.length; i++) {
			const k = localStorage.key(i) ?? '';
			const m = /^horscat:(?:partie|classique-ferme):(\d+)/.exec(k);
			if (m && Number(m[1]) >= PREMIERE_ETAPE_COMPTEE) aEffacer.push(k);
		}
		aEffacer.forEach((k) => localStorage.removeItem(k));
		localStorage.setItem(CLE_REMISE, '1');
	} catch {
		/* stockage bloqué */
	}
}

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
	if (numero < PREMIERE_ETAPE_COMPTEE) return chargerStats(essaisMax); // avant la remise à zéro
	const s = statsApresPartie(chargerStats(essaisMax), numero, gagne, nbEssais);
	ecrire(CLE_STATS, s);
	return s;
}

/** Toutes les parties terminées gardées sur cet appareil (classique et gruppetto, étape du jour et archives). */
export function partiesTerminees(): Partie[] {
	const out: Partie[] = [];
	try {
		for (let i = 0; i < localStorage.length; i++) {
			const m = localStorage.key(i)?.match(/^horscat:partie:(\d+)(:facile)?$/);
			const p = m && chargerPartie(Number(m[1]), m[2] ? 'facile' : 'classique');
			if (p?.revelation) out.push(p);
		}
	} catch {
		/* stockage bloqué */
	}
	return out;
}

/** Bilan d'un mode : parties finies, cols trouvés, et victoires par nombre d'essais (index 0 = du premier coup). */
export function bilan(parties: Partie[], mode: Mode, essaisMax: number) {
	const b = { jouees: 0, trouvees: 0, parEssais: Array<number>(essaisMax).fill(0) };
	for (const p of parties.filter((x) => x.mode === mode && x.revelation)) {
		b.jouees++;
		if (p.essais.some((e) => e.trouve)) {
			b.trouvees++;
			b.parEssais[p.essais.length - 1]++;
		}
	}
	return b;
}

/** Statistique anonyme (voir lib/server/stats.ts) : sans identifiant, envoyée sans attendre de réponse. */
export function envoyerEvenement(corps: object): void {
	try {
		const blob = new Blob([JSON.stringify(corps)], { type: 'application/json' });
		if (!navigator.sendBeacon?.('/api/evenement', blob)) fetch('/api/evenement', { method: 'POST', body: blob, keepalive: true }).catch(() => {});
	} catch {
		/* une statistique perdue ne doit jamais gêner le jeu */
	}
}
