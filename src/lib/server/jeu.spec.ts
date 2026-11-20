import { describe, expect, it } from 'vitest';
import { COLS } from './cols.ts';
import { PREMIER_JOUR, colDuNumero, dateDuNumero, distanceEtCap, indice, msAvantMinuit, numeroDuJour } from './jeu.ts';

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

describe('colDuNumero', () => {
	it('parcourt tous les cols sans répétition sur un cycle', () => {
		const ids = new Set(Array.from({ length: COLS.length }, (_, i) => colDuNumero(i + 1).id));
		expect(ids.size).toBe(COLS.length);
		expect(colDuNumero(1).id).toBe(colDuNumero(COLS.length + 1).id);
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
