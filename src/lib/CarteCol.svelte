<!--
	Carte de la révélation : la plus belle photo du col en grand, puis son histoire et une anecdote.
	`remplir` (ordinateur seulement) : la carte prend la hauteur restante. Les textes ne défilent jamais : ils gardent toute leur place, la photo se tasse en bandeau (voire disparaît) quand l'écran est bas.
-->
<script lang="ts">
	import type { Revelation } from './jeu.ts';

	type Props = { col: Revelation; remplir?: boolean };
	let { col, remplir = false }: Props = $props();

	// espace insécable avant les unités : « 7,4 % » ne se coupe pas en fin de ligne
	const insecable = (t: string) => t.replace(/(\d) (%|km|m)(?=[\s.,;:)!?]|$)/g, '$1 $2');
</script>

<article class="carte" class:remplir aria-label="Le {col.nom} en images et en histoires">
	<figure class="photo">
		{#if col.photo}
			<img src={col.photo.url} alt="Vue du {col.nom}" />
			<a class="credit" href={col.photo.page} target="_blank" rel="noopener">
				© {col.photo.auteur}{col.photo.licence ? `, ${col.photo.licence}` : ''}
			</a>
		{:else}
			<svg class="sans-photo" viewBox="0 0 300 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
				<path d="M0,150 L70,70 L105,98 L160,30 L215,92 L245,72 L300,128 L300,150 Z" fill="currentColor" opacity="0.5" />
				<path d="M160,30 L176,48 L166,46 L160,54 L152,45 L144,49 Z" fill="var(--carton)" />
			</svg>
		{/if}
		<figcaption>
			<strong>{Math.round(col.altitude)} m</strong>
			<span>{col.massif}</span>
		</figcaption>
	</figure>

	<!-- les cols sans récit n'ont que la photo : pas de zone de texte vide -->
	{#if col.histoire || col.anecdote || col.lien || col.clinDoeil}
	<div class="textes">
		{#if col.histoire}
			<section>
				<h3>Un peu d'histoire</h3>
				<p>{insecable(col.histoire)}</p>
			</section>
		{/if}
		{#if col.lien}
			<p class="video"><a href={col.lien.url} target="_blank" rel="noopener noreferrer">▶ {col.lien.texte}</a></p>
		{/if}
		{#if col.anecdote}
			<section>
				<h3>Le savais-tu ?</h3>
				<p>{insecable(col.anecdote)}</p>
			</section>
		{/if}
		{#if col.clinDoeil}
			<p class="ps"><span>P.-S.</span> {col.clinDoeil}</p>
		{/if}
	</div>
	{/if}
</article>

<style>
	.video {
		margin: 0;
	}
	.video a {
		font-weight: 700;
		color: var(--bleu);
		text-underline-offset: 3px;
	}
	.carte {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
	}

	.photo {
		position: relative;
		margin: 0;
		aspect-ratio: 3 / 2;
		overflow: hidden; /* photo tassée à 0 sur écran bas : sa légende et son crédit ne débordent pas sur les textes */
		background: oklch(0.82 0.04 70);
		color: oklch(0.45 0.06 60);
	}
	img,
	.sans-photo {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		object-fit: cover;
	}
	figcaption {
		position: absolute;
		inset-inline: 0;
		inset-block-end: 0;
		display: flex;
		align-items: baseline;
		gap: 10px;
		padding: 28px 14px 10px;
		color: oklch(0.985 0.01 88);
		background: linear-gradient(transparent, oklch(0.2 0.02 60 / 0.75));
	}
	figcaption strong {
		font-size: 1.4rem;
		font-weight: 800;
		font-style: italic;
	}
	figcaption span {
		font-weight: 600;
	}
	.credit {
		position: absolute;
		inset-block-start: 8px;
		inset-inline-end: 8px;
		max-inline-size: 70%;
		padding: 2px 8px;
		overflow: hidden;
		font-size: 0.7rem;
		white-space: nowrap;
		text-overflow: ellipsis;
		color: oklch(0.97 0.01 88);
		background: oklch(0.2 0.02 60 / 0.55);
		border-radius: 999px;
		text-decoration: none;
	}
	.credit:hover {
		text-decoration: underline;
	}

	.textes {
		display: grid;
		gap: 12px;
		padding: 14px 16px 16px;
	}
	h3 {
		margin: 0 0 2px;
		font-size: 0.85rem;
		font-weight: 800;
		font-style: italic;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--encre-douce);
	}
	.textes p {
		margin: 0;
		line-height: 1.45;
		max-inline-size: 65ch;
	}
	.ps {
		font-family: 'Caveat', cursive;
		font-size: 1.35rem;
		line-height: 1.1;
		color: oklch(0.42 0.13 255);
	}
	.ps span {
		font-weight: 700;
	}

	/* Ordinateur : la carte prend la hauteur restante de l'écran, sans défilement.
	 * Les textes passent d'abord (pas de zone qui défile) ; la photo prend ce qui reste, en bandeau si l'écran est bas. */
	@media (min-width: 960px) and (min-height: 600px) {
		.carte.remplir {
			flex: 1;
			min-block-size: 0;
		}
		.remplir .photo {
			aspect-ratio: auto;
			flex: 1 1 0;
			min-block-size: 0;
		}
		.remplir .textes {
			flex: none;
		}
	}
	/* écran bas (portable) : textes un peu plus serrés pour laisser un bandeau de photo */
	@media (min-width: 960px) and (min-height: 600px) and (max-height: 800px) {
		.remplir .textes {
			gap: 8px;
			padding: 10px 14px 12px;
		}
		.remplir .textes p {
			font-size: 0.92rem;
			line-height: 1.35;
			max-inline-size: none;
		}
		.remplir h3 {
			font-size: 0.78rem;
		}
	}
</style>
