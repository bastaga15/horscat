/** Règles du jeu côté serveur : col du jour et indices. Rien ici ne doit partir tel quel au client. */
import { error } from '@sveltejs/kit';
import { COLS, type Col } from './cols.ts';

/** Jour n°1 du jeu (heure de Paris).
 * shortcut: reculé de 30 jours pour avoir des archives de test ; remettre la date de lancement avant la mise en ligne publique. */
export const PREMIER_JOUR = '2026-10-21';
export const ESSAIS_MAX = 3;

/** Indices à la demande, du plus vague au plus précis. Gratuits, mais comptés dans le score partagé. */
export const INDICES: { libelle: string; valeur: (c: Col) => string }[] = [
	// meilleure catégorie obtenue au Tour (13 HC, 15 en 1re, 4 en 2e sur 32 cols : indice vague)
	{ libelle: 'Catégorie', valeur: (c) => (c.categorie === 'HC' ? 'Hors catégorie' : `${c.categorie}${c.categorie === '1' ? 're' : 'e'}`) },
	{ libelle: 'Massif', valeur: (c) => c.massif },
	{ libelle: 'Sommet', valeur: (c) => `${Math.round(c.altitude)} m` },
	{ libelle: 'Départ', valeur: (c) => c.versant.depart.replace(/ \(.*\)$/, '') }
];

/** Accepte le col du jour et les archives ; refuse les cols à venir (ils trahiraient les réponses futures). */
export function verifierNumero(numero: unknown): number {
	if (!Number.isInteger(numero) || (numero as number) < 1) error(400, 'Requête invalide.');
	if ((numero as number) > numeroDuJour()) error(404, "Ce col n'est pas encore sorti.");
	return numero as number;
}

/** Date (AAAA-MM-JJ) du col n°`numero`. */
export function dateDuNumero(numero: number): string {
	const [a, m, j] = PREMIER_JOUR.split('-').map(Number);
	return new Date(Date.UTC(a, m - 1, j + numero - 1)).toISOString().slice(0, 10);
}

/** Date du jour à Paris, au format AAAA-MM-JJ. */
export function dateParis(maintenant = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(maintenant);
}

export function numeroDuJour(maintenant = new Date()): number {
	const jour = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
	return Math.round((jour(dateParis(maintenant)) - jour(PREMIER_JOUR)) / 86_400_000) + 1;
}

/** Millisecondes avant le prochain minuit à Paris (changement de col). */
export function msAvantMinuit(maintenant = new Date()): number {
	const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' })
		.format(maintenant)
		.split(':')
		.map(Number);
	return (86_400 - (h * 3600 + m * 60 + s)) * 1000 - maintenant.getMilliseconds();
}

/** Ordre de passage des cols : mélange déterministe, pour ne pas suivre le classement du Tour.
 * shortcut: ajouter ou retirer un col change tout le calendrier ; figer un calendrier (data/calendrier.json) avant le lancement public. */
function ordre(cols: Col[]): Col[] {
	const rang = (id: string) => {
		let h = 2166136261; // FNV-1a
		for (const c of id + ':horscat') h = Math.imul(h ^ c.charCodeAt(0), 16777619);
		return h >>> 0;
	};
	return [...cols].sort((a, b) => rang(a.id) - rang(b.id));
}
const ORDRE = ordre(COLS);

export function colDuNumero(numero: number): Col {
	const n = ORDRE.length;
	return ORDRE[(((numero - 1) % n) + n) % n];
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

/** Ce que le client apprend une fois la partie finie. */
export function revelation(col: Col) {
	return {
		nom: col.nom,
		massif: col.massif,
		altitude: col.altitude,
		depart: col.versant.depart,
		piedAltitude: col.profil[0],
		source: col.source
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
		essaisMax: ESSAIS_MAX,
		nbIndices: INDICES.length,
		msAvantMinuit: aujourdhui ? msAvantMinuit() : 0,
		// altitudes relatives au pied : le profil seul ne doit pas trahir l'altitude du col
		profil: col.profil.map((z) => z - pied),
		stats: { km, dPlus: d_plus, penteMoy: pente_moy, penteMax: pente_max_km },
		cols: COLS.map(({ id, nom, massif }) => ({ id, nom, massif }))
	};
}
