import { describe, expect, it } from 'vitest';
import {
	flecheEmoji,
	normaliser,
	points,
	pointsEnJeu,
	bilan,
	remettreAZero,
	statsApresPartie,
	statsVides,
	suggestions,
	sourceDuLien,
	suiteDuClassique,
	textePartage,
	type Bonus,
	type IndiceClient
} from './jeu.ts';

const cols = [
	{ nom: 'Col du Tourmalet', massif: 'Pyrénées' },
	{ nom: 'Col de Menté', massif: 'Pyrénées' },
	{ nom: 'Col de la Croix-de-Fer', massif: 'Alpes' },
	{ nom: "L'Alpe d'Huez", massif: 'Alpes' },
	{ nom: 'Col de la Colombière', massif: 'Alpes' },
	{ nom: 'Col du Grand Colombier', massif: 'Jura' },
	{ nom: 'Mont Ventoux', massif: 'Alpes' },
	{ nom: 'Puy de Dôme', massif: 'Massif central' }
];
const noms = (s: string) => suggestions(s, cols).map((x) => x.col.nom);

describe('recherche', () => {
	it('ignore accents, casse et tirets', () => {
		expect(normaliser('Col de la Croix-de-Fer')).toBe('col de la croix de fer');
		expect(noms('mente')).toEqual(['Col de Menté']);
		expect(noms('CROIX DE')).toEqual(['Col de la Croix-de-Fer']);
		expect(noms('huez')).toEqual(["L'Alpe d'Huez"]);
	});

	it('met les noms significatifs devant les mots vides', () => {
		expect(noms('colomb')).toEqual(['Col de la Colombière', 'Col du Grand Colombier']);
		expect(noms('col')[0]).toMatch(/Colombi/); // « col » matche tout, Colombière/Colombier passent devant
		expect(noms('')).toEqual([]);
		expect(noms('zzz')).toEqual([]);
	});

	it('trouve un bout de nom au milieu d’un mot', () => {
		expect(noms('lomb')).toEqual(['Col de la Colombière', 'Col du Grand Colombier']);
	});

	it('le début d’un massif liste tous ses cols, après ceux dont le nom correspond', () => {
		const r = suggestions('alp', cols);
		expect(r.map((x) => x.col.nom)).toEqual(["L'Alpe d'Huez", 'Col de la Colombière', 'Col de la Croix-de-Fer', 'Mont Ventoux']);
		expect(r.map((x) => x.parMassif)).toEqual([false, true, true, true]);
		expect(noms('pyr')).toEqual(['Col de Menté', 'Col du Tourmalet']);
		expect(noms('massif c')).toEqual(['Puy de Dôme']);
	});
});

it('flèches sur 8 directions', () => {
	expect([0, 44, 46, 90, 180, 270, 359, -90].map(flecheEmoji)).toEqual(['⬆️', '↗️', '↗️', '➡️', '⬇️', '⬅️', '⬆️', '⬅️']);
});

describe('points et partage', () => {
	const e = (km: number, trouve = false): IndiceClient => ({ id: 'x', nom: 'X', trouve, distanceKm: km, cap: 90, ecartAltitude: 0, memeMassif: false });
	const b = (cout: number): Bonus => ({ cle: `k${cout}`, libelle: 'L', valeur: 'v', cout });

	it('100/70/40 selon l’essai, moins les indices, plancher à 5, 0 si raté', () => {
		expect(points('classique', [e(0, true)], [])).toBe(100);
		expect(points('classique', [e(80), e(0, true)], [b(15)])).toBe(55);
		expect(points('classique', [e(80), e(9), e(0, true)], [b(15), b(40)])).toBe(5);
		expect(points('classique', [e(80), e(9), e(3)], [])).toBe(0);
		expect(points('facile', [e(9), e(0, true)], [])).toBe(15);
		expect(pointsEnJeu('classique', [e(80)], [b(10)])).toBe(60);
	});

	it('texte de partage', () => {
		const url = 'https://horscat.fr';
		expect(textePartage({ numero: 3, mode: 'classique', essais: [e(420), e(80), e(0, true)], essaisMax: 3, bonus: [], url })).toBe(
			'HorsCat étape 3 · 3/3 · 40 pts 🏔️\n🟥 ➡️ 420 km\n🟧 ➡️ 80 km\n🟩\nhttps://horscat.fr'
		);
		expect(textePartage({ numero: 3, mode: 'facile', essais: [e(20)], essaisMax: 2, bonus: [b(10), b(15)], url }).split('\n')[0]).toBe(
			'HorsCat étape 3 (gruppetto) · X/2 · 💡2 · 0 pts 🏔️'
		);
	});
});

describe('stats', () => {
	it('série continue si on a gagné la veille, repart à 1 sinon, tombe à 0 en cas d’échec', () => {
		let s = statsVides(6);
		s = statsApresPartie(s, 1, true, 3);
		s = statsApresPartie(s, 2, true, 1);
		expect(s).toMatchObject({ jouees: 2, gagnees: 2, serie: 2, meilleureSerie: 2, repartition: [1, 0, 1, 0, 0, 0] });
		s = statsApresPartie(s, 4, true, 2); // jour 3 sauté
		expect(s.serie).toBe(1);
		s = statsApresPartie(s, 5, false, 6);
		expect(s).toMatchObject({ jouees: 4, gagnees: 3, serie: 0, meilleureSerie: 2 });
	});

	it('ne compte pas deux fois la même carte (partie rejouée) ni une carte plus ancienne', () => {
		const s = statsApresPartie(statsVides(3), 10, true, 2);
		expect(statsApresPartie(s, 10, false, 3)).toBe(s);
		expect(statsApresPartie(s, 4, true, 1)).toBe(s);
		expect(statsApresPartie(s, 11, true, 1).jouees).toBe(2);
	});

	it('remise à zéro du 26/11 : une seule fois, stats et parties dès l’étape 9 effacées, archives gardées', () => {
		const donnees = new Map<string, string>([
			['horscat:stats', '{"jouees":5,"dernierCompte":11}'],
			['horscat:partie:8', '{}'],
			['horscat:partie:9', '{}'],
			['horscat:partie:11:facile', '{}'],
			['horscat:classique-ferme:10', '1'],
			['autre:cle', 'x']
		]);
		globalThis.localStorage = {
			getItem: (k: string) => donnees.get(k) ?? null,
			setItem: (k: string, v: string) => void donnees.set(k, v),
			removeItem: (k: string) => void donnees.delete(k),
			key: (i: number) => [...donnees.keys()][i] ?? null,
			get length() {
				return donnees.size;
			}
		} as Storage;
		remettreAZero();
		expect([...donnees.keys()].sort()).toEqual(['autre:cle', 'horscat:partie:8', 'horscat:remise-a-zero:2026-11-26']);
		donnees.set('horscat:stats', '{"jouees":1}'); // partie jouée après la remise
		remettreAZero();
		expect(donnees.get('horscat:stats')).toBe('{"jouees":1}');
	});
});

describe('bilan par mode', () => {
	const rev = {} as never;
	const essai = (trouve: boolean) => ({ trouve }) as never;
	const partie = (mode: 'classique' | 'facile', trouve: boolean, n: number, fini = true) => ({
		numero: 1,
		mode,
		essais: Array.from({ length: n }, (_, i) => essai(trouve && i === n - 1)),
		bonus: [],
		revelation: fini ? rev : null
	});
	it('compte chaque mode à part, gruppetto compris', () => {
		const ps = [partie('classique', true, 2), partie('classique', false, 3), partie('facile', true, 1), partie('facile', true, 2), partie('facile', false, 1, false)];
		expect(bilan(ps, 'classique', 3)).toEqual({ jouees: 2, trouvees: 1, parEssais: [0, 1, 0] });
		expect(bilan(ps, 'facile', 2)).toEqual({ jouees: 2, trouvees: 2, parEssais: [1, 1] });
	});
});

describe('passage en gruppetto', () => {
	const classique = (essais: number, bonus: number, finie: boolean) =>
		({ numero: 1, mode: 'classique', essais: Array(essais).fill({}), bonus: Array(bonus).fill({}), revelation: finie ? {} : null }) as never;
	it('une partie classique commencée puis passée en gruppetto ne compte qu’une fois', () => {
		expect(suiteDuClassique('facile', classique(1, 0, false))).toBe(true);
		expect(suiteDuClassique('facile', classique(0, 1, false))).toBe(true);
	});
	it('nouvelle partie : classique jamais commencé, déjà fini, ou on joue en classique', () => {
		expect(suiteDuClassique('facile', classique(0, 0, false))).toBe(false);
		expect(suiteDuClassique('facile', classique(3, 0, true))).toBe(false);
		expect(suiteDuClassique('classique', classique(1, 0, false))).toBe(false);
	});
});

describe('liens courts', () => {
	it('garde une source connue, ignore le reste', () => {
		expect(sourceDuLien('?o=reddit')).toBe('reddit');
		expect(sourceDuLien('?o=linkedin&x=1')).toBe('linkedin');
		expect(sourceDuLien('?o=facebook')).toBeUndefined();
		expect(sourceDuLien('?o=')).toBeUndefined();
		expect(sourceDuLien('')).toBeUndefined();
		expect(sourceDuLien('?o=Reddit')).toBeUndefined(); // casse exacte : le lien court est en minuscules
	});
});
