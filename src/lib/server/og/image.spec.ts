import { describe, expect, it } from 'vitest';
import { colDuNumero } from '../jeu.ts';
import { hex, pngPartage, svgPartage, type Etape } from './image.ts';

describe('image de partage', () => {
	it('convertit l’OKLCH en hexadécimal', () => {
		expect(hex('oklch(1 0 0)')).toBe('#ffffff');
		expect(hex('oklch(0 0 0)')).toBe('#000000');
		expect(hex('oklch(0.628 0.2577 29.23)')).toBe('#ff0000');
	});

	it('montre le profil sans trahir le col, et sort un PNG', () => {
		const col = colDuNumero(1);
		const e: Etape = {
			numero: 1,
			date: '2026-11-15',
			niveau: 2,
			profil: col.profil.map((z) => z - col.profil[0]),
			km: col.versant.km,
			dPlus: col.versant.d_plus,
			penteMoy: col.versant.pente_moy,
			site: 'horscat.fr'
		};
		const svg = svgPartage(e);
		expect(svg).not.toContain(col.nom);
		expect(svg).not.toContain(`>${Math.round(col.altitude)}`);
		expect(svg).not.toContain(col.versant.depart);
		expect([...pngPartage(e).subarray(1, 4)].map((c) => String.fromCharCode(c)).join('')).toBe('PNG');
	});
});
