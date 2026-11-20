<script lang="ts">
	import { onMount } from 'svelte';
	import { chargerPartie } from '#lib/jeu.ts';

	let { data } = $props();

	type Etat = { libelle: string; classe: string };
	let etats = $state<Record<number, Etat>>({});
	const NIVEAUX = ['', 'Facile', 'Moyen', 'Expert'];

	const fmtDate = (d: string) =>
		new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)).replace(/ 1 /, ' 1er ');

	onMount(() => {
		etats = Object.fromEntries(
			data.cartes.map(({ numero }) => {
				const p = chargerPartie(numero);
				const gagne = p.essais.some((e) => e.trouve);
				const etat: Etat = p.revelation
					? gagne
						? { libelle: p.essais.length === 1 ? 'Victoire d’étape' : `Trouvé ${p.essais.length}/${data.essaisMax}`, classe: 'gagne' }
						: { libelle: p.essais.length < data.essaisMax ? 'Voiture-balai' : 'Hors délais', classe: 'perdu' }
					: p.essais.length
						? { libelle: 'En course', classe: 'encours' }
						: { libelle: 'Au départ', classe: '' };
				return [numero, etat];
			})
		);
	});
</script>

<svelte:head><title>Étapes précédentes · HorsCat</title></svelte:head>

<main>
	<header>
		<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour à l’étape du jour" width="520" height="440" /></a>
		<a class="lien" href="/">Étape du jour</a>
	</header>
	<h1>Les étapes précédentes</h1>
	<p class="chapeau">Tu as raté une étape ? Elles se recourent toutes, autant de fois que tu veux. Elles ne comptent pas dans tes stats.</p>

	<ol class="cartes">
		{#each data.cartes as c (c.numero)}
			{@const e = etats[c.numero]}
			<li>
				<a href={c.numero === data.jour ? '/' : `/archives/${c.numero}`} class={e?.classe}>
					<span class="n">Étape {c.numero}</span>
					<span class="date">{c.numero === data.jour ? "Aujourd'hui" : fmtDate(c.date)}</span>
					<span class="niveau" aria-label="Difficulté : {NIVEAUX[c.niveau]}"
						><span aria-hidden="true">{'▲'.repeat(c.niveau)}<span class="vide">{'▲'.repeat(3 - c.niveau)}</span></span>
						{NIVEAUX[c.niveau]}</span
					>
					<span class="etat">{e?.libelle ?? ' '}</span>
				</a>
			</li>
		{/each}
	</ol>
</main>

<footer>© 2026, HorsCat · <a href="/mentions-legales">Mentions légales et crédits</a></footer>

<style>
	main {
		max-inline-size: 1100px;
		margin-inline: auto;
		padding: 10px 16px 40px;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.accueil {
		display: flex;
	}
	header img {
		block-size: 72px;
		inline-size: auto;
		mix-blend-mode: multiply;
	}
	.lien {
		font-weight: 700;
		color: var(--encre);
		text-underline-offset: 3px;
		min-block-size: 44px;
		display: inline-flex;
		align-items: center;
	}
	h1 {
		margin: 12px 0 2px;
		font-size: clamp(2rem, 5vw, 2.6rem);
		font-weight: 800;
		font-style: italic;
		line-height: 1;
	}
	.chapeau {
		margin: 0 0 18px;
		color: var(--encre-douce);
	}
	.cartes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 10px;
	}
	.cartes a {
		display: grid;
		gap: 2px;
		padding: 12px 14px;
		color: var(--encre);
		text-decoration: none;
		background: var(--carton);
		border: 1.5px solid var(--filet);
		border-radius: var(--rayon);
		transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.cartes a:hover {
		transform: translate(-2px, -2px);
		box-shadow: 3px 3px 0 var(--encre);
		border-color: var(--encre);
	}
	.n {
		font-size: 1.5rem;
		font-weight: 800;
		font-style: italic;
		line-height: 1.1;
	}
	.date {
		color: var(--discret);
		font-size: 0.9rem;
	}
	.niveau {
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--encre-douce);
	}
	.niveau .vide {
		color: var(--filet);
	}
	.etat {
		margin-block-start: 6px;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--discret);
	}
	.cartes a.gagne {
		background: oklch(0.95 0.05 145);
		border-color: var(--vert);
	}
	.cartes a.gagne .etat {
		color: oklch(0.42 0.12 148);
	}
	.cartes a.perdu .etat {
		color: var(--rouge);
	}
	.cartes a.encours .etat {
		color: var(--encre);
	}
	footer {
		padding: 0 16px 20px;
		text-align: center;
		font-size: 0.85rem;
		color: var(--discret);
	}
	footer a {
		color: inherit;
		text-underline-offset: 2px;
	}
	@media (prefers-reduced-motion: reduce) {
		.cartes a {
			transition: none;
		}
	}
</style>
