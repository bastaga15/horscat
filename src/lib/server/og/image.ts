/** Image d'aperçu des liens partagés (1200×630) : le profil de l'étape en grand, sans rien qui trahisse le col.
 * Même règle que la page de jeu : altitudes relatives au pied, pas de nom, pas d'altitude absolue. */
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { classePente, kmTotal, troncons } from '#lib/profil.ts';
import { CARTE } from '#lib/theme.ts';
import extraGras from './BarlowSemiCondensed-ExtraBoldItalic.ttf?inline';
import semiGras from './BarlowSemiCondensed-SemiBold.ttf?inline';
import logo from './logo.png?inline';

/** « oklch(L C h) » -> « #rrggbb » : resvg ne lit pas l'OKLCH. */
export function hex(oklch: string): string {
	const [L, C, h] = oklch.match(/[\d.]+/g)!.map(Number);
	const a = C * Math.cos((h * Math.PI) / 180);
	const b = C * Math.sin((h * Math.PI) / 180);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const lin = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
	const srgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
	return '#' + lin.map((c) => Math.round(Math.min(1, Math.max(0, srgb(c))) * 255).toString(16).padStart(2, '0')).join('');
}

const fmt = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const base64 = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
// resvg (version Node) ne charge les polices que depuis des fichiers : on les écrit une fois dans le dossier temporaire
const POLICES = Object.entries({ 'horscat-extragras.ttf': extraGras, 'horscat-semigras.ttf': semiGras }).map(([nom, police]) => {
	const chemin = join(tmpdir(), nom);
	writeFileSync(chemin, base64(police));
	return chemin;
});

export type Etape = { numero: number; date: string; niveau: number; profil: number[]; km: number; dPlus: number; penteMoy: number; site: string };

export function svgPartage(e: Etape): string {
	const W = 1200, H = 630;
	const papier = hex(CARTE.papier), encre = hex('oklch(0.24 0.02 60)'), discret = hex(CARTE.discret), trait = hex(CARTE.trait);
	// zone du profil
	const x0 = 60, x1 = 1140, yBas = 548, yHaut = 268;
	const km = kmTotal(e.profil);
	const zMax = Math.max(...e.profil) * 1.04;
	const X = (k: number) => x0 + (k / km) * (x1 - x0);
	const Y = (z: number) => yBas - (z / zMax) * (yBas - yHaut);
	const point = (i: number) => `${X(i * (km / (e.profil.length - 1))).toFixed(1)},${Y(e.profil[i]).toFixed(1)}`;
	// tronçons d'au moins ~45 px, pour que chaque % reste lisible
	const longueur = km <= 6 ? 0.5 : (x1 - x0) / km >= 45 ? 1 : 2;

	const blocs = troncons(e.profil, longueur)
		.map((t) => {
			const c = classePente(t.pente);
			const pts = [`${X(t.debut).toFixed(1)},${yBas}`];
			for (let i = t.i0; i <= t.i1; i++) pts.push(point(i));
			pts.push(`${X(t.fin).toFixed(1)},${yBas}`);
			const largeur = X(t.fin) - X(t.debut);
			// tronçon trop bas pour contenir le % (début de montée) : texte en encre, posé sur le papier
			const bas = yBas - Y(Math.min(...e.profil.slice(t.i0, t.i1 + 1))) < 40;
			const etiquette =
				largeur >= 34
					? `<text x="${((X(t.debut) + X(t.fin)) / 2).toFixed(1)}" y="${yBas - 14}" text-anchor="middle" font-weight="600" font-size="${largeur >= 60 ? 24 : 19}" fill="${bas ? encre : hex(CARTE.texteSur[c])}">${fmt(t.pente)}</text>`
					: '';
			return `<polygon points="${pts.join(' ')}" fill="${hex(CARTE.rampe[c])}"/>
				<line x1="${X(t.debut).toFixed(1)}" y1="${yBas}" x2="${X(t.debut).toFixed(1)}" y2="${Y(e.profil[t.i0]).toFixed(1)}" stroke="${papier}" stroke-width="2" opacity="0.7"/>${etiquette}`;
		})
		.join('');
	const ligne = e.profil.map((_, i) => point(i)).join(' ');
	const pasKm = km <= 6 ? 1 : km <= 15 ? 2 : 5;
	const graduations = Array.from({ length: Math.floor(km / pasKm) + 1 }, (_, i) => i * pasKm)
		.filter((k) => X(k) < x1 - 50) // place pour « km » au bout de l'axe
		.map((k) => `<text x="${X(k).toFixed(1)}" y="${yBas + 30}" text-anchor="middle" font-weight="600" font-size="20" fill="${discret}">${fmt(k)}</text>`)
		.join('');
	const sommet = point(e.profil.length - 1).split(',').map(Number);
	const niveau = ['', 'Facile', 'Moyen', 'Expert'][e.niveau];
	const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
		.format(new Date(`${e.date}T12:00:00Z`))
		.replace(/^1 /, '1er ');

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Barlow Semi Condensed">
	<rect width="${W}" height="${H}" fill="${papier}"/>
	<rect x="18" y="18" width="${W - 36}" height="${H - 36}" rx="14" fill="none" stroke="${encre}" stroke-width="3"/>
	<image href="${logo}" x="52" y="40" width="190" height="171"/>
	<text x="270" y="118" font-weight="800" font-style="italic" font-size="84" fill="${encre}">Quel est ce col ?</text>
	<text x="272" y="170" font-weight="600" font-size="30" fill="${encre}">Étape ${e.numero} · ${date} · ${niveau}</text>
	<text x="272" y="212" font-weight="600" font-size="28" fill="${discret}">${fmt(e.km)} km · ${fmt(e.dPlus)} m de dénivelé · ${fmt(e.penteMoy)} % de moyenne</text>
	<text x="${W - 56}" y="80" text-anchor="end" font-weight="800" font-style="italic" font-size="30" fill="${encre}">${e.site}</text>
	${blocs}
	<polyline points="${ligne}" fill="none" stroke="${trait}" stroke-width="3" stroke-linejoin="round"/>
	<line x1="${x0}" y1="${yBas}" x2="${x1}" y2="${yBas}" stroke="${trait}" stroke-width="2"/>
	<path d="M${sommet[0] - 9},${sommet[1] - 8} l9,-16 l9,16 z" fill="${encre}"/>
	<text x="${sommet[0] - 16}" y="${sommet[1] - 14}" text-anchor="end" font-weight="800" font-style="italic" font-size="28" fill="${encre}">? m</text>
	${graduations}
	<text x="${x1}" y="${yBas + 30}" text-anchor="end" font-weight="600" font-size="20" fill="${discret}">km</text>
</svg>`;
}

export function pngPartage(e: Etape): Buffer {
	const r = new Resvg(svgPartage(e), {
		font: { fontFiles: POLICES, loadSystemFonts: false, defaultFontFamily: 'Barlow Semi Condensed' },
		fitTo: { mode: 'width', value: 1200 }
	});
	return r.render().asPng();
}
