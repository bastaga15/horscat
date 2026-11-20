import { error } from '@sveltejs/kit';
import { COLS } from '#lib/server/cols.ts';
import { revelation } from '#lib/server/jeu.ts';

// shortcut: outil interne de comparaison des cartes postales ; à retirer ou protéger avant le lancement public (comme /labo)
export const load = ({ url }) => {
	const id = url.searchParams.get('col') ?? 'mont-ventoux';
	const col = COLS.find((c) => c.id === id);
	if (!col) error(404, 'Col inconnu');
	return { col: revelation(col), cols: COLS.map(({ id, nom }) => ({ id, nom })), id };
};
