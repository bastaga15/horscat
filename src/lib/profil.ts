/** Géométrie d'un profil de col : découpage en tronçons, pentes, graduations. */

/** Distance entre deux points du profil (doit correspondre à STEP dans pipeline/build_cols.py). */
export const PAS_M = 100;

export type Troncon = {
	/** début et fin en km depuis le pied */
	debut: number;
	fin: number;
	/** indices (inclus) dans le tableau d'altitudes */
	i0: number;
	i1: number;
	/** pente moyenne du tronçon en % */
	pente: number;
};

/** Longueur des tronçons colorés : 500 m pour les montées courtes, 1 km au-delà (comme Climbfinder). */
export function longueurTroncon(km: number): number {
	return km <= 6 ? 0.5 : 1;
}

export function troncons(profil: number[], longueurKm = longueurTroncon(kmTotal(profil))): Troncon[] {
	const pas = Math.round((longueurKm * 1000) / PAS_M);
	const out: Troncon[] = [];
	for (let i0 = 0; i0 < profil.length - 1; i0 += pas) {
		const i1 = Math.min(i0 + pas, profil.length - 1);
		// un dernier bout de moins de 200 m est fusionné au tronçon précédent (pente trop bruitée)
		if (i1 - i0 < 2 && out.length) {
			const prev = out[out.length - 1];
			prev.i1 = i1;
			prev.fin = (i1 * PAS_M) / 1000;
			prev.pente = pente(profil, prev.i0, i1);
			break;
		}
		out.push({ debut: (i0 * PAS_M) / 1000, fin: (i1 * PAS_M) / 1000, i0, i1, pente: pente(profil, i0, i1) });
	}
	return out;
}

export function kmTotal(profil: number[]): number {
	return ((profil.length - 1) * PAS_M) / 1000;
}

function pente(profil: number[], i0: number, i1: number): number {
	return ((profil[i1] - profil[i0]) / ((i1 - i0) * PAS_M)) * 100;
}

/** Classe de pente 0..5 : <3, 3-5, 5-7, 7-9, 9-11, ≥11 %. Les thèmes associent une couleur à chaque classe. */
export const SEUILS = [3, 5, 7, 9, 11];
export function classePente(p: number): number {
	const i = SEUILS.findIndex((s) => p < s);
	return i === -1 ? SEUILS.length : i;
}

/** Graduations « rondes » entre min et max, environ `cible` traits. */
export function graduations(min: number, max: number, cible = 5): number[] {
	const brut = (max - min) / cible;
	const puissance = 10 ** Math.floor(Math.log10(brut));
	const pas = [1, 2, 2.5, 5, 10].map((m) => m * puissance).find((p) => p >= brut)!;
	const out: number[] = [];
	for (let v = Math.ceil(min / pas) * pas; v <= max + 1e-9; v += pas) out.push(Math.round(v * 1000) / 1000);
	return out;
}
