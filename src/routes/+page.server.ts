import { COLS } from '#lib/server/cols.ts';
import { ESSAIS_MAX, INDICES, colDuNumero, msAvantMinuit, numeroDuJour } from '#lib/server/jeu.ts';

export const load = () => {
	const numero = numeroDuJour();
	const col = colDuNumero(numero);
	const pied = col.profil[0];
	const { km, d_plus, pente_moy, pente_max_km } = col.versant;
	return {
		numero,
		essaisMax: ESSAIS_MAX,
		nbIndices: INDICES.length,
		msAvantMinuit: msAvantMinuit(),
		// altitudes relatives au pied : le profil seul ne doit pas trahir l'altitude du col
		profil: col.profil.map((z) => z - pied),
		stats: { km, dPlus: d_plus, penteMoy: pente_moy, penteMax: pente_max_km },
		cols: COLS.map(({ id, nom, massif }) => ({ id, nom, massif }))
	};
};
