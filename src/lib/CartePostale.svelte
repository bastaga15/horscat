<!--
	Carte postale de la révélation. Quatre variantes candidates (comparées sur /labo/cartes) :
	- sepia     : carte cycliste d'époque, photo virée sépia, bandeau jaune ;
	- souvenir  : carte touristique 60-70, couleurs passées, « Bons baisers du… » ;
	- affiche   : programme du Tour années 50, bichromie jaune et noir, titre massif ;
	- brevet    : carte de route des brevets cyclos, champs tapés, polaroïd, cachet « Contrôle ».
	`remplir` : la carte prend la hauteur restante et sa photo s'adapte (mise en page sur un seul écran).
-->
<script lang="ts">
	import type { Revelation } from './jeu.ts';

	export type Variante = 'sepia' | 'souvenir' | 'affiche' | 'brevet';
	type Props = { col: Revelation; numero: number; date: string; remplir?: boolean; variante?: Variante };
	let { col, numero, date, remplir = false, variante = 'sepia' }: Props = $props();

	const uid = $props.id();
	const [a, m, j] = $derived(date.split('-'));
	const MOIS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
	const dateCachet = $derived(`${+j}.${MOIS[+m - 1]}.${a}`);
	const cat = $derived(col.categorie === 'HC' ? 'HC' : `${col.categorie}${col.categorie === '1' ? 're' : 'e'}`);
	const altitude = $derived(`${Math.round(col.altitude)} m`);
	// « Bons baisers du Col du Tourmalet », « de la Planche des Belles Filles », « de L'Alpe d'Huez »
	const article = $derived(/^L'/.test(col.nom) ? 'de' : /^(Planche|Côte) /.test(col.nom) ? 'de la' : 'du');
</script>

{#snippet photo(classe = '')}
	{#if col.photo}
		<img class={classe} src={col.photo.url} alt="Vue du {col.nom}" loading="lazy" />
	{:else}
		<svg class="sans-photo" viewBox="0 0 300 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
			<path d="M0,150 L70,70 L105,98 L160,30 L215,92 L245,72 L300,128 L300,150 Z" fill="currentColor" opacity="0.5" />
			<path d="M160,30 L176,48 L166,46 L160,54 L152,45 L144,49 Z" fill="var(--carton)" />
		</svg>
		<p class="sans-photo-texte">Pas encore de photo libre de ce col</p>
	{/if}
{/snippet}

{#snippet timbre()}
	<div class="timbre" aria-hidden="true">
		<span class="cat">{cat}</span>
		<svg viewBox="0 0 40 18"><path d="M0,18 L12,6 L18,11 L26,2 L40,18 Z" fill="currentColor" /></svg>
		<span class="poste">HorsCat Postes</span>
	</div>
{/snippet}

{#snippet cachet(texte: string)}
	<svg class="tampon" viewBox="-60 -60 190 120" aria-hidden="true">
		<defs><path id="{uid}-cercle" d="M-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
		<circle r="44" fill="none" stroke="currentColor" stroke-width="2.5" />
		<circle r="31" fill="none" stroke="currentColor" stroke-width="1.2" />
		<text font-size="10" font-weight="700" letter-spacing="1.5"><textPath href="#{uid}-cercle">{texte}</textPath></text>
		<text y="-3" text-anchor="middle" font-size="13" font-weight="800">{+j}.{MOIS[+m - 1]}</text>
		<text y="12" text-anchor="middle" font-size="11" font-weight="700">{a}</text>
		{#each [0, 1, 2, 3] as i (i)}
			<path d="M52,{-24 + i * 16} q9,-6 18,0 t18,0 t18,0 t18,0" fill="none" stroke="currentColor" stroke-width="2.2" />
		{/each}
	</svg>
{/snippet}

{#snippet dos()}
	{#if col.anecdote}<p class="anecdote">{col.anecdote}</p>{/if}
	{#if col.clinDoeil}<p class="ps"><span>P.-S.</span> {col.clinDoeil}</p>{/if}
	{#if col.photo}
		<p class="credit">
			Photo : <a href={col.photo.page} target="_blank" rel="noopener">{col.photo.auteur}</a>, {col.photo.licence || 'licence libre'}, Wikimedia Commons
		</p>
	{/if}
{/snippet}

<article class="carte {variante}" class:remplir aria-label="Carte postale du {col.nom}">
	{#if variante === 'sepia'}
		<div class="cadre">
			{@render photo('vire-sepia')}
			<p class="bandeau">Souvenir du {col.nom} <span>· {altitude}</span></p>
			{@render timbre()}
			{@render cachet(`HORSCAT · CARTE N°${numero} · HORSCAT ·`)}
		</div>
		<div class="dos">{@render dos()}</div>
	{:else if variante === 'souvenir'}
		<div class="cadre">
			{@render photo('vire-retro')}
			<p class="bons-baisers"><span class="script">Bons baisers {article}</span><span class="gros">{col.nom}</span></p>
			{@render timbre()}
			{@render cachet(`HORSCAT · CARTE N°${numero} · HORSCAT ·`)}
		</div>
		<div class="dos">{@render dos()}</div>
	{:else if variante === 'affiche'}
		<p class="aff-kicker">HorsCat · Carte n°{numero} · {dateCachet}</p>
		<div class="cadre">
			{@render photo('bichromie')}
			<p class="aff-titre">{col.nom}</p>
			<p class="aff-alt"><strong>{Math.round(col.altitude)}</strong>m</p>
		</div>
		<div class="dos">{@render dos()}</div>
	{:else}
		<header class="br-tete">
			<p class="br-titre">Carte de route</p>
			<p class="br-sous">HorsCat · Brevet des cols · n°{numero}</p>
		</header>
		<div class="br-corps">
			<dl class="br-champs">
				<div><dt>Col</dt><dd>{col.nom}</dd></div>
				<div><dt>Altitude</dt><dd>{altitude}</dd></div>
				<div><dt>Catégorie</dt><dd>{cat === 'HC' ? 'Hors catégorie' : `${cat} catégorie`}</dd></div>
				<div><dt>Départ</dt><dd>{col.depart.replace(/ \(.*\)$/, '')}</dd></div>
				<div><dt>Pointé le</dt><dd>{dateCachet}</dd></div>
			</dl>
			<figure class="polaroid">
				<div class="cadre">{@render photo()}</div>
			</figure>
			<svg class="controle" viewBox="-50 -50 100 100" aria-hidden="true">
				<defs><path id="{uid}-ctrl" d="M-34,0 a34,34 0 1,1 68,0 a34,34 0 1,1 -68,0" /></defs>
				<circle r="44" fill="none" stroke="currentColor" stroke-width="3" />
				<circle r="27" fill="none" stroke="currentColor" stroke-width="1.5" />
				<text font-size="11" font-weight="800" letter-spacing="2"><textPath href="#{uid}-ctrl">CONTRÔLE · HORSCAT · CONTRÔLE ·</textPath></text>
				<text y="5" text-anchor="middle" font-size="15" font-weight="800">{cat}</text>
			</svg>
		</div>
		<div class="dos">
			{#if col.anecdote}<p class="anecdote"><span class="br-obs">Observations :</span> {col.anecdote}</p>{/if}
			{#if col.clinDoeil}<p class="ps"><span>P.-S.</span> {col.clinDoeil}</p>{/if}
			{#if col.photo}
				<p class="credit">
					Photo : <a href={col.photo.page} target="_blank" rel="noopener">{col.photo.auteur}</a>, {col.photo.licence || 'licence libre'}, Wikimedia
					Commons
				</p>
			{/if}
		</div>
	{/if}
</article>

<style>
	/* --- commun ----------------------------------------------------------- */
	.carte {
		display: flex;
		flex-direction: column;
		padding: 8px;
		background: oklch(0.965 0.022 86);
		border: 2px solid var(--encre);
		border-radius: 6px;
		box-shadow: 4px 4px 0 var(--encre);
	}
	.carte.remplir {
		flex: 1;
		min-block-size: 0;
	}
	.cadre {
		position: relative;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		border: 5px solid oklch(0.985 0.012 88);
		outline: 1px solid var(--filet);
		background: oklch(0.82 0.04 70);
		color: oklch(0.45 0.06 60);
	}
	.remplir .cadre {
		aspect-ratio: auto;
		flex: 1;
		min-block-size: 120px;
	}
	img,
	.sans-photo {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
	}
	.vire-sepia {
		filter: sepia(0.5) saturate(0.85) contrast(1.06) brightness(1.02);
	}
	.sans-photo-texte {
		position: absolute;
		inset-inline-start: 14px;
		inset-block-start: 12px;
		max-inline-size: 38%;
		margin: 0;
		font-family: 'Special Elite', monospace;
		font-size: 0.85rem;
	}
	.dos {
		padding: 10px 6px 2px;
	}
	.anecdote {
		margin: 0;
		font-family: 'Special Elite', monospace;
		font-size: 0.92rem;
		line-height: 1.4;
		color: oklch(0.28 0.03 60);
	}
	.ps {
		margin: 8px 0 0;
		font-family: 'Caveat', cursive;
		font-size: 1.35rem;
		line-height: 1.1;
		color: oklch(0.42 0.13 255);
		transform: rotate(-1deg);
	}
	.ps span {
		font-weight: 700;
	}
	.credit {
		margin: 8px 0 0;
		font-size: 0.72rem;
		color: var(--discret);
	}
	.credit a {
		color: inherit;
	}

	.timbre {
		position: absolute;
		inset-block-start: 8px;
		inset-inline-end: 8px;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 1px;
		inline-size: 64px;
		block-size: 76px;
		padding: 6px;
		text-align: center;
		color: oklch(0.97 0.02 85);
		background: oklch(0.52 0.16 28);
		/* bord dentelé : trous de perforation sur une bande de 5 px, union avec l'intérieur plein */
		mask:
			radial-gradient(circle at 50% 50%, transparent 2.6px, #000 3px) -5px -5px / 10px 10px round,
			linear-gradient(#000 0 0) center / calc(100% - 10px) calc(100% - 10px) no-repeat;
		transform: rotate(4deg);
	}
	.cat {
		font-size: 1.4rem;
		font-weight: 800;
		font-style: italic;
		line-height: 1;
	}
	.timbre svg {
		inline-size: 34px;
	}
	.poste {
		font-size: 0.45rem;
		font-weight: 700;
		line-height: 1.1;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	/* cachet à gauche du timbre, ondulations par-dessus le timbre : il « oblitère » comme un vrai */
	.tampon {
		position: absolute;
		inset-block-start: 4px;
		inset-inline-end: 22px;
		inline-size: 132px;
		color: oklch(0.25 0.05 265 / 0.7);
		font-family: var(--police);
		transform: rotate(-14deg);
		mix-blend-mode: multiply;
		pointer-events: none;
	}

	/* --- sépia : bandeau jaune ------------------------------------------- */
	.bandeau {
		position: absolute;
		inset-inline-start: 0;
		inset-block-end: 10px;
		max-inline-size: calc(100% - 16px);
		margin: 0;
		padding: 4px 12px 4px 10px;
		font-weight: 800;
		font-style: italic;
		font-size: 1rem;
		line-height: 1.15;
		text-transform: uppercase;
		letter-spacing: 0.02em;
		color: var(--encre);
		background: var(--jaune);
		box-shadow: 2px 2px 0 var(--encre);
	}
	.bandeau span {
		font-weight: 600;
		white-space: nowrap;
	}

	/* --- souvenir : « Bons baisers du… » --------------------------------- */
	.souvenir {
		background: oklch(0.985 0.008 90);
	}
	.souvenir .cadre {
		border: 8px solid oklch(0.985 0.008 90);
		outline: 0;
		border-radius: 10px;
	}
	.vire-retro {
		/* tirage couleur des années 70 : chaud, contrasté, un peu passé */
		filter: saturate(1.25) contrast(1.08) sepia(0.22) hue-rotate(-8deg) brightness(1.04);
	}
	.bons-baisers {
		position: absolute;
		inset-inline: 10px;
		inset-block-end: 8px;
		display: grid;
		margin: 0;
		line-height: 0.9;
	}
	.script {
		font-family: 'Caveat', cursive;
		font-weight: 700;
		font-size: 1.6rem;
		color: oklch(0.99 0.01 90);
		text-shadow: 0 2px 4px oklch(0.2 0.03 60 / 0.6);
	}
	.gros {
		font-weight: 800;
		font-style: italic;
		font-size: clamp(1.8rem, 3.2vw, 2.6rem);
		text-transform: uppercase;
		letter-spacing: -0.01em;
		color: var(--jaune);
		-webkit-text-stroke: 1.5px var(--encre);
		paint-order: stroke fill;
		text-shadow: 3px 3px 0 var(--encre);
	}

	/* --- affiche : programme du Tour années 50 ---------------------------- */
	.affiche {
		padding: 10px;
		background: var(--jaune);
		border-width: 3px;
		border-radius: 0;
	}
	.aff-kicker {
		margin: 0 0 6px;
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	.affiche .cadre {
		border: 3px solid var(--encre);
		outline: 0;
		background: var(--jaune);
	}
	.bichromie {
		/* bichromie jaune et noir : la photo en gris fort, fondue sur le jaune */
		filter: grayscale(1) contrast(1.45) brightness(1.08);
		mix-blend-mode: multiply;
	}
	.aff-titre {
		position: absolute;
		inset-inline: 0;
		inset-block-end: 0;
		margin: 0;
		padding: 18px 12px 8px;
		font-weight: 800;
		font-style: italic;
		font-size: clamp(1.8rem, 3vw, 2.5rem);
		line-height: 0.95;
		text-transform: uppercase;
		color: var(--jaune);
		background: linear-gradient(transparent, var(--encre) 45%);
	}
	.aff-alt {
		position: absolute;
		inset-block-start: 10px;
		inset-inline-end: 10px;
		display: grid;
		place-content: center;
		inline-size: 76px;
		aspect-ratio: 1;
		margin: 0;
		font-weight: 700;
		line-height: 0.9;
		text-align: center;
		color: oklch(0.98 0.01 85);
		background: oklch(0.55 0.2 28);
		border: 3px solid var(--encre);
		border-radius: 50%;
		transform: rotate(-8deg);
	}
	.aff-alt strong {
		font-size: 1.5rem;
		font-style: italic;
	}
	.affiche .anecdote {
		font-family: var(--police);
		font-size: 1rem;
		font-weight: 600;
		color: var(--encre);
	}

	/* --- brevet : carte de route cyclo ------------------------------------ */
	.brevet {
		position: relative;
		padding: 12px 14px;
		background:
			repeating-linear-gradient(transparent 0 27px, oklch(0.8 0.04 240 / 0.35) 27px 28px),
			oklch(0.97 0.018 92);
	}
	.br-tete {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		padding-block-end: 6px;
		border-block-end: 2px solid var(--encre);
	}
	.br-titre {
		margin: 0;
		font-weight: 800;
		font-style: italic;
		font-size: 1.3rem;
		text-transform: uppercase;
	}
	.br-sous {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--encre-douce);
	}
	.br-corps {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 42%;
		gap: 12px;
		padding-block-start: 10px;
	}
	.remplir .br-corps {
		flex: 1;
		min-block-size: 0;
	}
	.br-champs {
		margin: 0;
		display: grid;
		align-content: start;
		gap: 4px;
	}
	.br-champs div {
		display: flex;
		gap: 6px;
		align-items: baseline;
		border-block-end: 1px dotted var(--encre-douce);
	}
	.br-champs dt {
		font-size: 0.75rem;
		font-weight: 700;
		text-transform: uppercase;
		color: var(--encre-douce);
		white-space: nowrap;
	}
	.br-champs dd {
		margin: 0;
		font-family: 'Special Elite', monospace;
		font-size: 0.95rem;
	}
	.polaroid {
		position: relative;
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 6px 6px 22px;
		background: oklch(0.99 0.004 90);
		box-shadow: 0 3px 8px oklch(0.3 0.04 60 / 0.3);
		transform: rotate(3deg);
	}
	.polaroid::before {
		/* bout de scotch */
		content: '';
		position: absolute;
		inset-block-start: -10px;
		inset-inline-start: 30%;
		inline-size: 60px;
		block-size: 20px;
		background: oklch(0.92 0.04 95 / 0.75);
		transform: rotate(-6deg);
	}
	.polaroid .cadre {
		border: 0;
		outline: 0;
		aspect-ratio: 1;
	}
	.remplir .polaroid .cadre {
		aspect-ratio: auto;
		flex: 1;
		min-block-size: 90px;
	}
	.controle {
		position: absolute;
		inset-block-end: -6px;
		inset-inline-start: 34%;
		inline-size: 92px;
		color: oklch(0.5 0.19 28 / 0.75);
		font-family: var(--police);
		transform: rotate(-16deg);
		mix-blend-mode: multiply;
		pointer-events: none;
	}
	.br-obs {
		font-family: var(--police);
		font-weight: 700;
		text-transform: uppercase;
		font-size: 0.75rem;
		color: var(--encre-douce);
	}
</style>
