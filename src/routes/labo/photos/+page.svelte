<script lang="ts">
	let { data } = $props();
	let copie = $state('');

	async function copier(id: string, fichier: string) {
		const ligne = `"${id}": ${JSON.stringify(fichier)},`;
		try {
			await navigator.clipboard.writeText(ligne);
			copie = ligne;
		} catch {
			copie = `Copie impossible, la voici : ${ligne}`;
		}
	}
	const badges = (labels: string) =>
		[labels.includes('featured') && '★ Featured', labels.includes('quality') && 'Quality', labels.includes('valued') && 'Valued'].filter(Boolean);
</script>

<svelte:head><title>Labo des photos · HorsCat</title></svelte:head>

<main>
	<h1>Photos des cols</h1>
	<p>
		Les meilleures photos de Wikimedia Commons pour chaque col, de la mieux notée à la moins bien notée. La photo encadrée est celle du jeu.
		Clique une photo pour copier sa ligne, à coller dans <code>data/photos.json</code>, puis relance le pipeline.
	</p>
	{#if copie}<p class="copie" role="status">Copié : <code>{copie}</code></p>{/if}

	{#each data.cols as c (c.id)}
		<section>
			<h2>{c.nom}</h2>
			{#if c.candidates.length}
				<ul>
					{#each c.candidates as p (p.fichier)}
						<li class:retenue={p.url === c.retenue}>
							<button onclick={() => copier(c.id, p.fichier)} title={p.fichier}>
								<img src={p.url} alt={p.fichier} loading="lazy" />
							</button>
							<p class="meta">
								{#each badges(p.labels) as b (b)}<span class="badge">{b}</span>{/each}
								<span>{p.note} · {p.largeur}×{p.hauteur}</span>
							</p>
							<p class="fichier">{p.fichier}</p>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="vide">Aucune candidate sur Commons (catégorie absente ou vide).</p>
			{/if}
		</section>
	{/each}
</main>

<style>
	main {
		max-inline-size: 1400px;
		margin-inline: auto;
		padding: 20px 16px 48px;
	}
	h1 {
		margin: 0;
		font-style: italic;
		font-weight: 800;
	}
	.copie {
		position: sticky;
		inset-block-start: 0;
		z-index: 1;
		padding: 8px 12px;
		background: var(--jaune);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
	}
	section {
		margin-block-start: 26px;
	}
	h2 {
		margin: 0 0 8px;
		font-style: italic;
		font-weight: 800;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 12px;
	}
	li {
		padding: 6px;
		background: var(--carton);
		border: 1.5px solid var(--filet);
		border-radius: var(--rayon);
	}
	li.retenue {
		border: 3px solid var(--encre);
		box-shadow: 3px 3px 0 var(--encre);
	}
	button {
		display: block;
		inline-size: 100%;
		padding: 0;
		border: 0;
		background: none;
	}
	img {
		display: block;
		inline-size: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: 4px;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 8px;
		margin: 6px 0 0;
		font-size: 0.8rem;
		color: var(--discret);
	}
	.badge {
		padding: 0 6px;
		font-weight: 700;
		color: var(--encre);
		background: var(--jaune);
		border-radius: 999px;
	}
	.fichier {
		margin: 2px 0 0;
		font-size: 0.72rem;
		color: var(--discret);
		overflow-wrap: anywhere;
	}
	.vide {
		color: var(--discret);
	}
</style>
