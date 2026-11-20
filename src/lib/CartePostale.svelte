<!--
	Carte postale de la révélation, façon carte cycliste d'époque : photo virée sépia, timbre dentelé,
	tampon d'oblitération, anecdote tapée à la machine et P.-S. manuscrit (l'easter egg du créateur).
	`remplir` : la photo prend la hauteur restante (mise en page sur un seul écran).
-->
<script lang="ts">
	import type { Revelation } from './jeu.ts';

	type Props = { col: Revelation; numero: number; date: string; remplir?: boolean };
	let { col, numero, date, remplir = false }: Props = $props();

	const uid = $props.id();
	const [a, m, j] = $derived(date.split('-'));
	const MOIS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
	const timbre = $derived(col.categorie === 'HC' ? 'HC' : `${col.categorie}${col.categorie === '1' ? 're' : 'e'}`);
</script>

<article class="carte" class:remplir aria-label="Carte postale du {col.nom}">
	<div class="photo">
		{#if col.photo}
			<img src={col.photo.url} alt="Vue du {col.nom}" loading="lazy" />
		{:else}
			<svg class="sans-photo" viewBox="0 0 300 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
				<path d="M0,150 L70,70 L105,98 L160,30 L215,92 L245,72 L300,128 L300,150 Z" fill="currentColor" opacity="0.5" />
				<path d="M160,30 L176,48 L166,46 L160,54 L152,45 L144,49 Z" fill="var(--carton)" />
			</svg>
			<p class="sans-photo-texte">Pas encore de photo libre de ce col</p>
		{/if}
		<p class="bandeau">Souvenir du {col.nom} <span>· {Math.round(col.altitude)} m</span></p>

		<div class="timbre" aria-hidden="true">
			<span class="cat">{timbre}</span>
			<svg viewBox="0 0 40 18"><path d="M0,18 L12,6 L18,11 L26,2 L40,18 Z" fill="currentColor" /></svg>
			<span class="poste">HorsCat Postes</span>
		</div>

		<svg class="tampon" viewBox="-60 -60 190 120" aria-hidden="true">
			<defs><path id="{uid}-cercle" d="M-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
			<circle r="44" fill="none" stroke="currentColor" stroke-width="2.5" />
			<circle r="31" fill="none" stroke="currentColor" stroke-width="1.2" />
			<text font-size="10" font-weight="700" letter-spacing="1.5"><textPath href="#{uid}-cercle">HORSCAT · CARTE N°{numero} · HORSCAT ·</textPath></text>
			<text y="-3" text-anchor="middle" font-size="13" font-weight="800">{+j}.{MOIS[+m - 1]}</text>
			<text y="12" text-anchor="middle" font-size="11" font-weight="700">{a}</text>
			{#each [0, 1, 2, 3] as i (i)}
				<path d="M52,{-24 + i * 16} q9,-6 18,0 t18,0 t18,0 t18,0" fill="none" stroke="currentColor" stroke-width="2.2" />
			{/each}
		</svg>
	</div>

	<div class="dos">
		{#if col.anecdote}
			<p class="anecdote">{col.anecdote}</p>
		{/if}
		{#if col.clinDoeil}
			<p class="ps"><span>P.-S.</span> {col.clinDoeil}</p>
		{/if}
		{#if col.photo}
			<p class="credit">
				Photo : <a href={col.photo.page} target="_blank" rel="noopener">{col.photo.auteur}</a>, {col.photo.licence || 'licence libre'}, Wikimedia Commons
			</p>
		{/if}
	</div>
</article>

<style>
	.carte {
		display: flex;
		flex-direction: column;
		padding: 8px;
		background: oklch(0.965 0.022 86);
		border: 2px solid var(--encre);
		border-radius: 6px;
		box-shadow: 4px 4px 0 var(--encre);
		transform: rotate(-0.6deg);
	}
	.carte.remplir {
		min-block-size: 0;
		flex: 1;
	}

	.photo {
		position: relative;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		border: 5px solid oklch(0.985 0.012 88);
		outline: 1px solid var(--filet);
		background: oklch(0.82 0.04 70);
		color: oklch(0.45 0.06 60);
	}
	.remplir .photo {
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
	img {
		/* virage sépia des cartes d'époque, sans écraser la photo */
		filter: sepia(0.5) saturate(0.85) contrast(1.06) brightness(1.02);
	}
	/* en haut à gauche : le sommet du dessin est au centre, le timbre à droite */
	.sans-photo-texte {
		position: absolute;
		inset-inline-start: 14px;
		inset-block-start: 12px;
		max-inline-size: 38%;
		margin: 0;
		font-family: 'Special Elite', monospace;
		font-size: 0.85rem;
	}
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
</style>
