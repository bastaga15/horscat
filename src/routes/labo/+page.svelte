<script lang="ts">
	import { page } from '$app/state';
	import ProfilCol from '#lib/ProfilCol.svelte';

	let { data } = $props();

	const params = page.url.searchParams;
	let choix = $state(params.get('col') ?? 'col-du-tourmalet');
	let mode = $state<'jeu' | 'revele'>(params.get('mode') === 'jeu' ? 'jeu' : 'revele');
	const col = $derived(data.cols.find((c) => c.id === choix) ?? data.cols[0]);
	const fmt = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
</script>

<svelte:head><title>Labo des profils · HorsCat</title></svelte:head>

<main>
	<h1>Labo des profils</h1>
	<p>Relecture des {data.cols.length} cols générés par le pipeline.</p>
	<div class="reglages">
		<select bind:value={choix} aria-label="Col">
			{#each data.cols as c (c.id)}<option value={c.id}>{c.nom} ({c.massif})</option>{/each}
		</select>
		<label><input type="checkbox" checked={mode === 'jeu'} onchange={(e) => (mode = e.currentTarget.checked ? 'jeu' : 'revele')} /> Mode jeu</label>
	</div>
	<p class="infos">
		<strong>{col.nom}</strong> depuis {col.versant.depart} : {fmt(col.versant.km)} km, {col.versant.d_plus} m D+, {fmt(col.versant.pente_moy)} % de
		moyenne, {fmt(col.versant.pente_max_km ?? 0)} % max sur 1 km.
	</p>
	<div class="planche">
		{#key col.id + mode}
			<ProfilCol profil={col.profil} {mode} altitude={col.altitude} label={col.nom} />
		{/key}
	</div>
</main>

<style>
	main {
		max-inline-size: 900px;
		margin-inline: auto;
		padding: 24px 16px;
	}
	h1 {
		margin: 0;
		font-style: italic;
		font-weight: 800;
	}
	.reglages {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 20px;
		align-items: center;
		margin-block: 12px;
	}
	select {
		font: inherit;
		min-block-size: 44px;
		max-inline-size: 100%;
	}
	.planche {
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		overflow: hidden;
	}
</style>
