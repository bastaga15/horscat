<script lang="ts">
	import { goto } from '$app/navigation';
	import CartePostale, { type Variante } from '#lib/CartePostale.svelte';

	let { data } = $props();

	const VARIANTES: { cle: Variante; nom: string; pitch: string }[] = [
		{ cle: 'sepia', nom: '1 · Sépia', pitch: 'Carte cycliste d’époque : photo virée sépia, bandeau jaune, timbre et cachet.' },
		{ cle: 'souvenir', nom: '2 · Bons baisers', pitch: 'Carte touristique des années 70 : couleurs passées, « Bons baisers du… » en grand.' },
		{ cle: 'affiche', nom: '3 · Affiche', pitch: 'Programme du Tour années 50 : bichromie jaune et noir, titre massif, altitude en pastille.' },
		{ cle: 'brevet', nom: '4 · Carte de route', pitch: 'Carte de pointage des brevets cyclos : champs tapés, polaroïd scotché, cachet « Contrôle ».' }
	];
	const aujourdhui = new Date().toISOString().slice(0, 10);
</script>

<svelte:head><title>Labo des cartes postales · HorsCat</title></svelte:head>

<main>
	<h1>Cartes postales</h1>
	<p>
		Quatre styles pour la révélation, à la taille du panneau de droite sur ordinateur.
		<select value={data.id} onchange={(e) => goto(`?col=${e.currentTarget.value}`)} aria-label="Col">
			{#each data.cols as c (c.id)}<option value={c.id}>{c.nom}</option>{/each}
		</select>
	</p>
	<div class="grille">
		{#each VARIANTES as v (v.cle)}
			<section>
				<h2>{v.nom}</h2>
				<p class="pitch">{v.pitch}</p>
				<div class="panneau">
					<CartePostale col={data.col} numero={31} date={aujourdhui} variante={v.cle} remplir />
				</div>
			</section>
		{/each}
	</div>
</main>

<style>
	main {
		max-inline-size: 1200px;
		margin-inline: auto;
		padding: 20px 16px 48px;
	}
	h1 {
		margin: 0;
		font-style: italic;
		font-weight: 800;
	}
	select {
		font: inherit;
		min-block-size: 40px;
		margin-inline-start: 8px;
	}
	.grille {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 460px), 1fr));
		gap: 28px;
		margin-block-start: 18px;
	}
	h2 {
		margin: 0;
		font-style: italic;
		font-weight: 800;
	}
	.pitch {
		margin: 2px 0 10px;
		color: var(--encre-douce);
	}
	/* même gabarit que le panneau de droite en fin de partie (1366x650) */
	.panneau {
		display: flex;
		flex-direction: column;
		inline-size: min(100%, 470px);
		block-size: 420px;
	}
</style>
