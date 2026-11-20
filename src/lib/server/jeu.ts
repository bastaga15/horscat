/** Règles du jeu côté serveur : calendrier, indices, mode facile, révélation. Rien ici ne doit partir tel quel au client. */
import { error } from '@sveltejs/kit';
import { COLS, CLINS_DOEIL, RECITS, type Col } from './cols.ts';

/** Jour n°1 du jeu (heure de Paris).
 * shortcut: reculé de 30 jours pour avoir des archives de test ; remettre la date de lancement avant la mise en ligne publique. */
export const PREMIER_JOUR = '2026-10-21';
export const ESSAIS_MAX = 3;
export const ESSAIS_FACILE = 2;

export type Mode = 'classique' | 'facile';

/** Indices au choix. Le coût (en points) suit ce que l'indice dévoile : le départ désigne presque le col. */
export const INDICES: { cle: string; libelle: string; cout: number; valeur: (c: Col) => string }[] = [
	{ cle: 'difficulte', libelle: 'Difficulté', cout: 10, valeur: (c) => (c.categorie === 'HC' ? 'Hors catégorie' : `${c.categorie}${c.categorie === '1' ? 're' : 'e'} catégorie`) },
	{ cle: 'massif', libelle: 'Massif', cout: 15, valeur: (c) => c.massif },
	{ cle: 'sommet', libelle: 'Altitude', cout: 20, valeur: (c) => `${Math.round(c.altitude)} m` },
	{ cle: 'depart', libelle: 'Départ', cout: 40, valeur: (c) => c.versant.depart.replace(/ \(.*\)$/, '') }
];

/** Accepte le col du jour et les archives ; refuse les cols à venir (ils trahiraient les réponses futures). */
export function verifierNumero(numero: unknown): number {
	if (!Number.isInteger(numero) || (numero as number) < 1) error(400, 'Requête invalide.');
	if ((numero as number) > numeroDuJour()) error(404, "Ce col n'est pas encore sorti.");
	return numero as number;
}

/** Date du jour à Paris, au format AAAA-MM-JJ. */
export function dateParis(maintenant = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(maintenant);
}

export function numeroDuJour(maintenant = new Date()): number {
	const jour = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
	return Math.round((jour(dateParis(maintenant)) - jour(PREMIER_JOUR)) / 86_400_000) + 1;
}

/** Date (AAAA-MM-JJ) du col n°`numero`. */
export function dateDuNumero(numero: number): string {
	const [a, m, j] = PREMIER_JOUR.split('-').map(Number);
	return new Date(Date.UTC(a, m - 1, j + numero - 1)).toISOString().slice(0, 10);
}

/** Millisecondes avant le prochain minuit à Paris (changement de col). */
export function msAvantMinuit(maintenant = new Date()): number {
	const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' })
		.format(maintenant)
		.split(':')
		.map(Number);
	return (86_400 - (h * 3600 + m * 60 + s)) * 1000 - maintenant.getMilliseconds();
}

// --- Calendrier façon mots croisés du NYT : facile en début de semaine, expert le week-end ---------
/** Niveau par jour de la semaine (0 = dimanche … 6 = samedi) : 1 facile, 2 moyen, 3 expert. */
export const NIVEAU_DU_JOUR = [3, 1, 1, 2, 2, 2, 3];
export const NOMS_NIVEAUX = ['', 'Facile', 'Moyen', 'Expert'];

const hachage = (s: string) => {
	let h = 2166136261; // FNV-1a
	for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
	return h >>> 0;
};
/** Cols de chaque niveau, dans un ordre mélangé fixe (pour ne pas suivre le classement du Tour).
 * shortcut: ajouter ou retirer un col change le calendrier ; figer un calendrier (data/calendrier.json) avant le lancement public. */
const PAR_NIVEAU = [1, 2, 3].map((n) =>
	COLS.filter((c) => c.difficulte === n).sort((a, b) => hachage(a.id + ':horscat') - hachage(b.id + ':horscat'))
);

export function niveauDuNumero(numero: number): number {
	return NIVEAU_DU_JOUR[new Date(`${dateDuNumero(numero)}T12:00:00Z`).getUTCDay()];
}

/** Le k-ième jour d'un niveau donné prend le k-ième col de ce niveau : pas de répétition avant d'avoir tout vu. */
export function colDuNumero(numero: number): Col {
	const niveau = niveauDuNumero(numero);
	let k = 0;
	for (let n = 1; n < numero; n++) if (niveauDuNumero(n) === niveau) k++;
	const liste = PAR_NIVEAU[niveau - 1];
	return liste[k % liste.length];
}

/** Distance (km) et cap (degrés, 0 = nord, sens horaire) de a vers b. */
export function distanceEtCap(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
	const rad = Math.PI / 180;
	const [la1, la2, dLon] = [a.lat * rad, b.lat * rad, (b.lon - a.lon) * rad];
	const h = Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
	const km = 2 * 6371 * Math.asin(Math.sqrt(h));
	const cap = (Math.atan2(Math.sin(dLon) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLon)) / rad + 360) % 360;
	return { km, cap };
}

export type Indice = {
	id: string;
	nom: string;
	trouve: boolean;
	/** km entre le col proposé et le col du jour */
	distanceKm: number;
	/** direction à suivre depuis le col proposé pour aller vers le bon, en degrés */
	cap: number;
	/** altitude du col du jour moins celle du col proposé (> 0 : le bon est plus haut) */
	ecartAltitude: number;
	memeMassif: boolean;
};

export function indice(propose: Col, cible: Col): Indice {
	const { km, cap } = distanceEtCap(propose, cible);
	return {
		id: propose.id,
		nom: propose.nom,
		trouve: propose.id === cible.id,
		distanceKm: Math.round(km),
		cap: Math.round(cap),
		ecartAltitude: Math.round(cible.altitude - propose.altitude),
		memeMassif: propose.massif === cible.massif
	};
}

/** Mode facile : le bon col + 3 leurres, du même massif d'abord, puis les plus proches. Même tirage pour tout le monde. */
export function choixFacile(numero: number): { id: string; nom: string }[] {
	const cible = colDuNumero(numero);
	const leurres = COLS.filter((c) => c.id !== cible.id)
		.map((c) => ({ c, cle: (c.massif === cible.massif ? 0 : 1e6) + distanceEtCap(c, cible).km + (hachage(c.id + numero) % 40) }))
		.sort((a, b) => a.cle - b.cle)
		.slice(0, 3)
		.map((x) => x.c);
	return [cible, ...leurres]
		.sort((a, b) => hachage(a.id + ':' + numero) - hachage(b.id + ':' + numero))
		.map(({ id, nom }) => ({ id, nom }));
}

/** Ce que le client apprend une fois la partie finie : le col, sa photo et ses récits. */
export function revelation(col: Col) {
	return {
		nom: col.nom,
		massif: col.massif,
		altitude: col.altitude,
		depart: col.versant.depart,
		categorie: col.categorie,
		piedAltitude: col.profil[0],
		source: col.source,
		photo: col.photo,
		histoire: RECITS[col.id]?.histoire ?? null,
		anecdote: RECITS[col.id]?.anecdote ?? null,
		clinDoeil: CLINS_DOEIL[col.id] ?? null
	};
}

/** Données envoyées à la page de jeu pour le col n°`numero` (jour ou archive). */
export function donneesJeu(numero: number) {
	const col = colDuNumero(numero);
	const pied = col.profil[0];
	const { km, d_plus, pente_moy, pente_max_km } = col.versant;
	const aujourdhui = numero === numeroDuJour();
	return {
		numero,
		date: dateDuNumero(numero),
		aujourdhui,
		niveau: niveauDuNumero(numero),
		essaisMax: ESSAIS_MAX,
		essaisFacile: ESSAIS_FACILE,
		// pas de coût affiché : le barème se découvre en jouant
		indices: INDICES.map(({ cle, libelle }) => ({ cle, libelle })),
		msAvantMinuit: aujourdhui ? msAvantMinuit() : 0,
		// altitudes relatives au pied : le profil seul ne doit pas trahir l'altitude du col
		profil: col.profil.map((z) => z - pied),
		stats: { km, dPlus: d_plus, penteMoy: pente_moy, penteMax: pente_max_km },
		cols: COLS.map(({ id, nom, massif }) => ({ id, nom, massif }))
	};
}
