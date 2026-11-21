import { dev } from '$app/env';
import { error, fail } from '@sveltejs/kit';
import { execFile } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { CLINS_DOEIL, COLS, RECITS } from '#lib/server/cols.ts';
import { colDuNumero, dateDuNumero, numeroDuJour } from '#lib/server/jeu.ts';

// Outil interne de relecture (photos + textes, dans l'ordre du calendrier). Il écrit dans data/ : développement seulement.
// Les actions ne passent pas par le layout du labo : le garde-fou est refait ici.
type Candidate = { fichier: string; url: string; page: string; auteur: string; licence: string; labels: string; note: number; largeur: number; hauteur: number };
const fichiers = import.meta.glob('../../../../data/photos-candidats.json', { eager: true, import: 'default' });
const CANDIDATES = (Object.values(fichiers)[0] ?? {}) as Record<string, Candidate[]>;

const PHOTOS = () => resolve(process.cwd(), 'data/photos.json');
const lirePhotos = async () => JSON.parse(await readFile(PHOTOS(), 'utf-8')) as Record<string, string>;
const ecrirePhotos = (p: Record<string, string>) => writeFile(PHOTOS(), JSON.stringify(p, null, 1) + '\n', 'utf-8');

export const load = async ({ url }) => {
	if (!dev) error(404, 'Page introuvable');
	const jour = numeroDuJour();
	const de = Math.max(1, Number(url.searchParams.get('de')) || jour);
	const a = Math.min(103, Number(url.searchParams.get('a')) || de + 13);
	const manuelles = await lirePhotos();
	return {
		jour,
		de,
		a,
		total: COLS.length,
		etapes: Array.from({ length: Math.max(0, a - de + 1) }, (_, i) => de + i).map((numero) => {
			const c = colDuNumero(numero);
			return {
				numero,
				date: dateDuNumero(numero),
				id: c.id,
				nom: c.nom,
				massif: c.massif,
				niveau: c.difficulte,
				source: c.source,
				photo: c.photo,
				manuelle: manuelles[c.id] ?? null,
				candidates: CANDIDATES[c.id] ?? [],
				histoire: RECITS[c.id]?.histoire ?? null,
				anecdote: RECITS[c.id]?.anecdote ?? null,
				clin: CLINS_DOEIL[c.id] ?? null
			};
		})
	};
};

/** Accepte un nom de fichier, « File:Nom.jpg » ou l'adresse de la page Commons. */
const nettoyer = (v: FormDataEntryValue | null) =>
	decodeURIComponent(
		String(v ?? '')
			.trim()
			.replace(/^.*\/wiki\//, '')
			.replace(/^(File|Fichier):/i, '')
	).replaceAll('_', ' ');

export const actions = {
	/** Retient une photo (nom de fichier Commons) pour un col : écrit data/photos.json. */
	choisir: async ({ request }) => {
		if (!dev) error(404, 'Page introuvable');
		const f = await request.formData();
		const id = String(f.get('id') ?? '');
		const fichier = nettoyer(f.get('fichier'));
		if (!COLS.some((c) => c.id === id) || !/\.(jpe?g|png|webp)$/i.test(fichier)) {
			return fail(400, { message: 'Col ou fichier invalide (il faut un nom en .jpg, .png ou .webp).' });
		}
		const p = await lirePhotos();
		p[id] = fichier;
		await ecrirePhotos(p);
		return { ok: true };
	},
	/** Retire le choix manuel : le pipeline reprend sa meilleure note. */
	oublier: async ({ request }) => {
		if (!dev) error(404, 'Page introuvable');
		const id = String((await request.formData()).get('id') ?? '');
		const p = await lirePhotos();
		delete p[id];
		await ecrirePhotos(p);
		return { ok: true };
	},
	/** Relance le pipeline (cache disque, une vingtaine de secondes) pour que cols.json reprenne les choix. */
	appliquer: async () => {
		if (!dev) error(404, 'Page introuvable');
		try {
			await promisify(execFile)('python', ['-X', 'utf8', 'build_cols.py'], { cwd: resolve(process.cwd(), 'pipeline'), timeout: 300_000 });
			return { ok: true, applique: true };
		} catch (e) {
			return fail(500, { message: `Le pipeline a échoué : ${String(e).slice(0, 300)}` });
		}
	}
};
