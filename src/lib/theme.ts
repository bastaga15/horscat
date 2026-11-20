/** Ambiance « carte topo » : papier de carte IGN, courbes de niveau, rampe de pente en OKLCH.
 * Rampe à luminosité décroissante (lisible en daltonisme, doublée des étiquettes de %), une couleur par classe de `classePente`. */
export const CARTE = {
	papier: 'oklch(0.955 0.024 88)',
	papierFonce: 'oklch(0.915 0.032 85)',
	encre: 'oklch(0.36 0.05 55)',
	discret: 'oklch(0.56 0.06 60)',
	courbe: 'oklch(0.62 0.07 62)',
	trait: 'oklch(0.3 0.045 50)',
	rampe: [
		'oklch(0.87 0.09 135)',
		'oklch(0.86 0.13 100)',
		'oklch(0.77 0.15 70)',
		'oklch(0.66 0.17 46)',
		'oklch(0.55 0.18 31)',
		'oklch(0.42 0.13 25)'
	],
	texteSur: [
		'oklch(0.36 0.05 55)',
		'oklch(0.36 0.05 55)',
		'oklch(0.3 0.05 55)',
		'oklch(0.98 0.01 80)',
		'oklch(0.98 0.01 80)',
		'oklch(0.98 0.01 80)'
	]
};

/** Libellés de la légende, alignés sur SEUILS. */
export const LEGENDE = ['< 3 %', '3-5', '5-7', '7-9', '9-11', '≥ 11 %'];
