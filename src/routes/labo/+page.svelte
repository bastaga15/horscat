<script lang="ts">
	import { page } from '$app/state';
	import ProfilCol from '#lib/ProfilCol.svelte';
	import { LEGENDE, THEMES, type NomTheme } from '#lib/themes.ts';

	let { data } = $props();

	const params = page.url.searchParams;
	let choix = $state(params.get('col') ?? 'col-du-tourmalet');
	let mode = $state<'jeu' | 'revele'>(params.get('mode') === 'revele' ? 'revele' : 'jeu');
	const col = $derived(data.cols.find((c) => c.id === choix) ?? data.cols[0]);
	const fmt = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
	const themes = Object.entries(THEMES) as [NomTheme, (typeof THEMES)[NomTheme]][];
</script>

<svelte:head><title>Labo des profils · HorsCat</title></svelte:head>

<main>
	<header>
		<h1>Labo des profils</h1>
		<p>Quatre directions pour le profil qui sera partagé tous les jours. Même col, même données.</p>
		<div class="reglages">
			<label>
				Col
				<select bind:value={choix}>
					{#each data.cols as c (c.id)}
						<option value={c.id}>{c.nom} ({c.massif})</option>
					{/each}
				</select>
			</label>
			<div class="bascule" role="group" aria-label="Mode d'affichage">
				<button aria-pressed={mode === 'jeu'} onclick={() => (mode = 'jeu')}>Mode jeu</button>
				<button aria-pressed={mode === 'revele'} onclick={() => (mode = 'revele')}>Révélé</button>
			</div>
		</div>
	</header>

	<div class="grille">
		{#each themes as [cle, t] (cle)}
			<section class="planche" style:--fond={t.fond} style:--encre={t.encre} style:--discret={t.discret} style:font-family={t.police}>
				<div class="entete">
					<p class="nom-theme">{t.nom}</p>
					{#if mode === 'revele'}
						<h2 style:font-family={cle === 'affiche' ? t.policeChiffres : t.police}>{col.nom}</h2>
						<p class="depuis">depuis {col.versant.depart}</p>
					{:else}
						<h2 style:font-family={cle === 'affiche' ? t.policeChiffres : t.police}>Col mystère</h2>
						<p class="depuis">Devine-le en 6 essais</p>
					{/if}
					<dl>
						<div><dt>Distance</dt><dd>{fmt(col.versant.km)} km</dd></div>
						<div><dt>Dénivelé</dt><dd>{col.versant.d_plus} m</dd></div>
						<div><dt>Pente moy.</dt><dd>{fmt(col.versant.pente_moy)} %</dd></div>
						<div><dt>Max 1 km</dt><dd>{fmt(col.versant.pente_max_km ?? 0)} %</dd></div>
					</dl>
				</div>
				{#key col.id + mode}
					<ProfilCol profil={col.profil} theme={cle} {mode} altitude={col.altitude} label={mode === 'jeu' ? 'Profil du col mystère' : col.nom} />
				{/key}
				<ul class="legende" aria-label="Légende des pentes">
					{#each t.rampe as c, i (i)}
						<li><span style:background={c}></span>{LEGENDE[i]}</li>
					{/each}
				</ul>
				<p class="pitch">{t.pitch}</p>
			</section>
		{/each}
	</div>
</main>

<style>
	:global(body) {
		margin: 0;
		background: oklch(0.97 0.004 260);
		color: oklch(0.25 0.01 260);
		font-family: 'Figtree', system-ui, sans-serif;
	}
	main {
		max-inline-size: 1280px;
		margin-inline: auto;
		padding: clamp(16px, 4vw, 48px) clamp(16px, 3vw, 40px) 64px;
	}
	header {
		margin-block-end: 32px;
	}
	h1 {
		font-size: clamp(1.8rem, 4vw, 2.6rem);
		font-weight: 800;
		letter-spacing: -0.02em;
		margin: 0 0 6px;
	}
	header > p {
		margin: 0 0 20px;
		max-inline-size: 60ch;
		color: oklch(0.45 0.01 260);
	}
	.reglages {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 20px;
		align-items: end;
	}
	label {
		display: grid;
		gap: 4px;
		font-size: 0.85rem;
		font-weight: 600;
	}
	select,
	button {
		font: inherit;
		font-size: 1rem;
		border-radius: 8px;
		border: 1px solid oklch(0.82 0.01 260);
		background: oklch(0.995 0.002 260);
		padding: 8px 12px;
		min-block-size: 44px;
	}
	.bascule {
		display: flex;
	}
	.bascule button {
		cursor: pointer;
		font-weight: 600;
	}
	.bascule button:first-child {
		border-radius: 8px 0 0 8px;
	}
	.bascule button:last-child {
		border-radius: 0 8px 8px 0;
		border-inline-start: 0;
	}
	.bascule button[aria-pressed='true'] {
		background: oklch(0.28 0.02 260);
		color: oklch(0.98 0.004 260);
		border-color: oklch(0.28 0.02 260);
	}
	.grille {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: clamp(20px, 3vw, 36px);
	}
	@media (min-width: 960px) {
		.grille {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	select {
		max-inline-size: 100%;
	}
	.planche {
		background: var(--fond);
		color: var(--encre);
		border-radius: 14px;
		overflow: hidden;
		padding-block-end: 16px;
	}
	.entete {
		padding: 18px 18px 6px;
	}
	.nom-theme {
		margin: 0 0 10px;
		font-size: 0.8rem;
		color: var(--discret);
		font-weight: 600;
	}
	h2 {
		margin: 0;
		font-size: clamp(1.6rem, 3.4vw, 2.2rem);
		line-height: 1.05;
		font-weight: 800;
	}
	.depuis {
		margin: 4px 0 14px;
		color: var(--discret);
		min-block-size: 1.2em;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(4, auto);
		justify-content: start;
		gap: 4px 22px;
		margin: 0;
	}
	dt {
		font-size: 0.75rem;
		color: var(--discret);
	}
	dd {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 420px) {
		dl {
			grid-template-columns: repeat(2, auto);
		}
	}
	.legende {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		padding: 4px 18px 0;
		margin: 0;
		font-size: 0.78rem;
		color: var(--discret);
	}
	.legende li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.legende span {
		inline-size: 14px;
		block-size: 10px;
		border-radius: 2px;
	}
	.pitch {
		margin: 12px 18px 0;
		font-size: 0.9rem;
		color: var(--discret);
	}
</style>
