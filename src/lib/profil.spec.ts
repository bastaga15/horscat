import { describe, expect, it } from 'vitest';
import { classePente, graduations, kmTotal, troncons } from './profil.ts';

const rampe = (n: number, pente: number, depart = 1000) =>
	Array.from({ length: n + 1 }, (_, i) => depart + (i * 100 * pente) / 100);

describe('troncons', () => {
	it('découpe 10 km en 10 tronçons de 1 km avec la bonne pente', () => {
		const t = troncons(rampe(100, 8));
		expect(t).toHaveLength(10);
		expect(t[0]).toMatchObject({ debut: 0, fin: 1, i0: 0, i1: 10 });
		expect(t.every((x) => Math.abs(x.pente - 8) < 1e-9)).toBe(true);
	});

	it('passe à 500 m pour une montée courte', () => {
		expect(troncons(rampe(30, 10))).toHaveLength(6);
	});

	it('fusionne un reliquat de 100 m au tronçon précédent', () => {
		const t = troncons(rampe(101, 6)); // 10,1 km
		expect(t).toHaveLength(10);
		expect(t[9]).toMatchObject({ fin: 10.1, i1: 101 });
	});

	it('garde un dernier tronçon partiel de 300 m', () => {
		const t = troncons(rampe(103, 6));
		expect(t).toHaveLength(11);
		expect(t[10]).toMatchObject({ debut: 10, fin: 10.3 });
	});
});

describe('classePente', () => {
	it('range les pentes par paliers de 2 %', () => {
		expect([0, 2.9, 3, 6.5, 8, 10.9, 11, 18].map(classePente)).toEqual([0, 0, 1, 2, 3, 4, 5, 5]);
	});
});

describe('graduations', () => {
	it('donne des valeurs rondes', () => {
		expect(graduations(712, 2115)).toEqual([1000, 1500, 2000]);
		expect(graduations(0, 18)).toEqual([0, 5, 10, 15]);
		expect(graduations(0, 3.1)).toEqual([0, 1, 2, 3]);
		expect(graduations(0, 3.1, 8)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3]);
	});
});

it('kmTotal', () => {
	expect(kmTotal(rampe(181, 7))).toBe(18.1);
});
