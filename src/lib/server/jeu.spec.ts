import { describe, expect, it } from 'vitest';
import { COLS } from './cols.ts';
import {
	NIVEAU_DU_JOUR,
	PREMIER_JOUR,
	choixFacile,
	colDuNumero,
	dateDuNumero,
	distanceEtCap,
	indice,
	msAvantMinuit,
	niveauDuNumero,
	numeroDuJour
} from './jeu.ts';

describe('numeroDuJour', () => {
	it('change à minuit heure de Paris, pas à minuit UTC', () => {
		const j = numeroDuJour(new Date('2026-11-20T12:00:00Z'));
		expect(numeroDuJour(new Date('2026-11-20T22:59:00Z'))).toBe(j); // 23h59 à Paris (UTC+1)
		expect(numeroDuJour(new Date('2026-11-20T23:00:00Z'))).toBe(j + 1); // minuit à Paris
		expect(numeroDuJour(new Date('2027-07-14T21:59:00Z'))).toBe(j + 236); // heure d'été (UTC+2) : 23h59
		expect(numeroDuJour(new Date('2027-07-14T22:00:00Z'))).toBe(j + 237);
	});

	it('dateDuNumero est l’inverse de numeroDuJour', () => {
		expect(dateDuNumero(1)).toBe(PREMIER_JOUR);
		const n = numeroDuJour(new Date('2027-03-01T12:00:00Z'));
		expect(dateDuNumero(n)).toBe('2027-03-01');
	});
});

describe('msAvantMinuit', () => {
	it('compte jusqu’au prochain minuit de Paris', () => {
		expect(msAvantMinuit(new Date('2026-11-20T22:00:00.000Z'))).toBe(3_600_000);
		expect(msAvantMinuit(new Date('2027-07-14T21:00:00.000Z'))).toBe(3_600_000);
	});
});

describe('calendrier', () => {
	it('le niveau suit le jour de la semaine (facile lundi, expert le week-end)', () => {
		for (let n = 1; n <= 60; n++) {
			const jour = new Date(`${dateDuNumero(n)}T12:00:00Z`).getUTCDay();
			expect(niveauDuNumero(n)).toBe(NIVEAU_DU_JOUR[jour]);
			expect(colDuNumero(n).difficulte).toBe(niveauDuNumero(n));
		}
		expect(NIVEAU_DU_JOUR[1]).toBe(1); // lundi
		expect(NIVEAU_DU_JOUR[0]).toBe(3); // dimanche
	});

	it('pas de répétition dans un niveau avant d’avoir vu tous ses cols', () => {
		for (const niveau of [1, 2, 3]) {
			const taille = COLS.filter((c) => c.difficulte === niveau).length;
			const ids = [];
			for (let n = 1; ids.length < taille; n++) if (niveauDuNumero(n) === niveau) ids.push(colDuNumero(n).id);
			expect(new Set(ids).size).toBe(taille);
		}
	});
});

describe('mode facile', () => {
	it('4 propositions distinctes dont la bonne, leurres du même massif d’abord', () => {
		for (const n of [1, 7, 15, 31]) {
			const choix = choixFacile(n);
			const cible = colDuNumero(n);
			expect(choix).toHaveLength(4);
			expect(new Set(choix.map((c) => c.id)).size).toBe(4);
			expect(choix.map((c) => c.id)).toContain(cible.id);
			const memeMassif = COLS.filter((c) => c.massif === cible.massif).length;
			const leurres = choix.filter((c) => c.id !== cible.id).map((c) => COLS.find((x) => x.id === c.id)!);
			expect(leurres.filter((c) => c.massif === cible.massif).length).toBe(Math.min(3, memeMassif - 1));
			expect(choixFacile(n)).toEqual(choix); // même tirage pour tout le monde
		}
	});
});

describe('indices', () => {
	it('distance et cap entre deux points connus', () => {
		const { km, cap } = distanceEtCap({ lat: 45, lon: 6 }, { lat: 46, lon: 6 });
		expect(km).toBeCloseTo(111.2, 0);
		expect(cap).toBeCloseTo(0, 5);
		expect(distanceEtCap({ lat: 45, lon: 6 }, { lat: 45, lon: 5 }).cap).toBeCloseTo(270, 0);
	});

	it('Tourmalet proposé, Galibier attendu : loin, vers l’est, plus haut', () => {
		const tourmalet = COLS.find((c) => c.id === 'col-du-tourmalet')!;
		const galibier = COLS.find((c) => c.id === 'col-du-galibier')!;
		const i = indice(tourmalet, galibier);
		expect(i.trouve).toBe(false);
		expect(i.distanceKm).toBeGreaterThan(450);
		expect(i.cap).toBeGreaterThan(45);
		expect(i.cap).toBeLessThan(90);
		expect(i.ecartAltitude).toBe(galibier.altitude - tourmalet.altitude);
		expect(i.memeMassif).toBe(false);
		expect(indice(galibier, galibier)).toMatchObject({ trouve: true, distanceKm: 0, ecartAltitude: 0 });
	});
});
