<!--
	Carte de la révélation : la plus belle photo du col en grand, puis son histoire et une anecdote.
	`remplir` : la carte prend la hauteur restante ; la photo s'adapte, les textes défilent dans leur zone si besoin.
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
	.carte.remplir {
		flex: 1;
		min-block-size: 0;
	}

	.photo {
		position: relative;
		margin: 0;
		aspect-ratio: 3 / 2;
		background: oklch(0.82 0.04 70);
		color: oklch(0.45 0.06 60);
	}
	/* sur ordinateur, la photo prend toute la place que les textes lui laissent */
	.remplir .photo {
		aspect-ratio: auto;
		flex: 1 1 0;
		min-block-size: 200px;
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
	/* sur ordinateur, les textes défilent dans leur zone plutôt que de rapetisser la photo à rien */
	.remplir .textes {
		flex: 0 1 auto;
		max-block-size: 52%;
		overflow-y: auto;
		overscroll-behavior: contain;
		/* fondu en bas : signale qu'il reste du texte ; la marge basse laisse lire la dernière ligne une fois en bas */
		padding-block-end: 28px;
		mask-image: linear-gradient(#000 calc(100% - 28px), transparent);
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
</style>
