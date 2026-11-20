/** Les 4 directions visuelles candidates. Couleurs en OKLCH ; rampe de pente à luminosité décroissante
 * (lisible en daltonisme, renforcée par les étiquettes de %). Une couleur par classe de `classePente`. */

export type NomTheme = 'carte' | 'affiche' | 'tele' | 'epure';

export type Theme = {
	nom: string;
	pitch: string;
	fond: string;
	encre: string;
	discret: string;
	police: string;
	policeChiffres: string;
	rampe: string[];
	/** couleur du texte posé sur chaque classe */
	texteSur: string[];
	trait: string;
	epaisseurTrait: number;
};

export const THEMES: Record<NomTheme, Theme> = {
	carte: {
		nom: 'Carte topo',
		pitch: 'Le papier de la carte IGN dépliée sur la table du petit-déj.',
		fond: 'oklch(0.955 0.024 88)',
		encre: 'oklch(0.36 0.05 55)',
		discret: 'oklch(0.62 0.07 62)',
		police: "'Barlow Semi Condensed', sans-serif",
		policeChiffres: "'Barlow Semi Condensed', sans-serif",
		rampe: [
			'oklch(0.87 0.09 135)',
			'oklch(0.86 0.13 100)',
			'oklch(0.77 0.15 70)',
			'oklch(0.66 0.17 46)',
			'oklch(0.55 0.18 31)',
			'oklch(0.42 0.13 25)'
		],
		texteSur: ['oklch(0.36 0.05 55)', 'oklch(0.36 0.05 55)', 'oklch(0.3 0.05 55)', 'oklch(0.98 0.01 80)', 'oklch(0.98 0.01 80)', 'oklch(0.98 0.01 80)'],
		trait: 'oklch(0.3 0.045 50)',
		epaisseurTrait: 1.6
	},
	affiche: {
		nom: 'Affiche rétro',
		pitch: 'Lithographie du Tour, années 50 : aplats, soleil, encre qui déborde.',
		fond: 'oklch(0.925 0.055 86)',
		encre: 'oklch(0.27 0.06 265)',
		discret: 'oklch(0.5 0.06 60)',
		police: "'Big Shoulders Display', sans-serif",
		policeChiffres: "'Bowlby One', sans-serif",
		rampe: [
			'oklch(0.74 0.11 168)',
			'oklch(0.84 0.15 92)',
			'oklch(0.72 0.17 55)',
			'oklch(0.6 0.2 32)',
			'oklch(0.47 0.17 25)',
			'oklch(0.31 0.08 265)'
		],
		texteSur: ['oklch(0.27 0.06 265)', 'oklch(0.27 0.06 265)', 'oklch(0.27 0.06 265)', 'oklch(0.95 0.04 86)', 'oklch(0.95 0.04 86)', 'oklch(0.95 0.04 86)'],
		trait: 'oklch(0.27 0.06 265)',
		epaisseurTrait: 2.6
	},
	tele: {
		nom: 'Habillage télé',
		pitch: "L'incrustation du direct, quand l'étape bascule dans le final.",
		fond: 'oklch(0.2 0.03 258)',
		encre: 'oklch(0.96 0.01 258)',
		discret: 'oklch(0.62 0.03 258)',
		police: "'Saira Condensed', sans-serif",
		policeChiffres: "'Saira Condensed', sans-serif",
		rampe: [
			'oklch(0.82 0.15 160)',
			'oklch(0.9 0.17 118)',
			'oklch(0.86 0.17 88)',
			'oklch(0.76 0.18 56)',
			'oklch(0.66 0.22 29)',
			'oklch(0.6 0.24 352)'
		],
		texteSur: Array(6).fill('oklch(0.2 0.03 258)'),
		trait: 'oklch(0.98 0.01 258)',
		epaisseurTrait: 2.2
	},
	epure: {
		nom: 'Épuré',
		pitch: 'Le profil et rien d’autre, à la Climbfinder, avec la route en relief.',
		fond: 'oklch(0.985 0.004 95)',
		encre: 'oklch(0.3 0.015 260)',
		discret: 'oklch(0.6 0.012 260)',
		police: "'Figtree', sans-serif",
		policeChiffres: "'Figtree', sans-serif",
		rampe: [
			'oklch(0.8 0.15 145)',
			'oklch(0.87 0.16 105)',
			'oklch(0.8 0.16 75)',
			'oklch(0.68 0.19 45)',
			'oklch(0.56 0.2 28)',
			'oklch(0.37 0.1 20)'
		],
		texteSur: ['oklch(0.3 0.015 260)', 'oklch(0.3 0.015 260)', 'oklch(0.99 0.004 95)', 'oklch(0.99 0.004 95)', 'oklch(0.99 0.004 95)', 'oklch(0.99 0.004 95)'],
		trait: 'oklch(0.3 0.015 260)',
		epaisseurTrait: 1.2
	}
};

/** Libellés de la légende, alignés sur SEUILS. */
export const LEGENDE = ['< 3 %', '3-5', '5-7', '7-9', '9-11', '≥ 11 %'];
