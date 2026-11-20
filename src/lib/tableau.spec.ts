import { describe, expect, it } from 'vitest';
import { duree, pourcent, remplirJours, tranchesSeries } from './tableau.ts';

describe('tableau de bord', () => {
	it('regroupe les séries en tranches', () => {
		const t = tranchesSeries([{ serie: 0, n: 2 }, { serie: 1, n: 5 }, { serie: 4, n: 1 }, { serie: 6, n: 2 }, { serie: 12, n: 4 }]);
		expect(t.map((x) => x.n)).toEqual([2, 5, 0, 0, 3, 4]);
	});

	it('complète les jours sans événement, à cheval sur deux mois', () => {
		const jours = remplirJours([{ jour: '2026-12-01', visites: 4, debuts: 3, fins: 2 }], '2026-12-02', 4);
		expect(jours.map((j) => j.jour)).toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
		expect(jours.map((j) => j.visites)).toEqual([0, 0, 4, 0]);
	});

	it('écrit les durées et les parts', () => {
		expect([duree(null), duree(48), duree(65), duree(4320)]).toEqual(['n/a', '48 s', '1 min 05', '1 h 12']);
		expect([pourcent(1, 3), pourcent(0, 0)]).toEqual(['33 %', 'n/a']);
	});
});
