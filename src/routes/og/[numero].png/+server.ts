import { colDuNumero, dateDuNumero, msAvantMinuit, niveauDuNumero, numeroDuJour, verifierNumero } from '#lib/server/jeu.ts';
import { pngPartage } from '#lib/server/og/image.ts';

/** Image d'aperçu de l'étape n°`numero` (balise og:image). Les étapes à venir sont refusées, comme partout. */
export const GET = ({ params, url }) => {
	const numero = verifierNumero(Number(params.numero));
	const col = colDuNumero(numero);
	const pied = col.profil[0];
	const png = pngPartage({
		numero,
		date: dateDuNumero(numero),
		niveau: niveauDuNumero(numero),
		profil: col.profil.map((z) => z - pied),
		km: col.versant.km,
		dPlus: col.versant.d_plus,
		penteMoy: col.versant.pente_moy,
		site: url.host
	});
	// une étape passée ne change plus ; celle du jour se garde en cache jusqu'à minuit
	const duree = numero < numeroDuJour() ? 31_536_000 : Math.max(60, Math.floor(msAvantMinuit() / 1000));
	return new Response(new Uint8Array(png), {
		headers: { 'content-type': 'image/png', 'cache-control': `public, max-age=${duree}, s-maxage=${duree}` }
	});
};
