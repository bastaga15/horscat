<!-- Relecture des étapes dans l'ordre du calendrier : texte, photo actuelle et autres photos possibles. Développement seulement. -->
<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidateAll } from '$app/navigation';

	let { data, form } = $props();
	const plage = $derived(`de=${data.de}&a=${data.a}`); // une action garde la plage d'étapes affichée
	let occupe = $state(false);
	let modifie = $state(false); // des choix sont écrits dans photos.json mais pas encore appliqués à cols.json

	const NIVEAUX = ['', 'Facile', 'Moyen', 'Expert'];
	const jour = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
	const badges = (labels: string) => [labels.includes('featured') && '★ Featured', labels.includes('quality') && 'Quality', labels.includes('valued') && 'Valued'].filter(Boolean);

	const soumettre: SubmitFunction = () => {
		occupe = true;
		return async ({ result, update }) => {
			if (result.type === 'success') modifie = !result.data?.applique;
			occupe = false;
			await update({ reset: false });
			await invalidateAll();
		};
	};
</script>

<svelte:head><title>Relecture des étapes · HorsCat</title></svelte:head>

<main>
	<header>
		<h1>Relecture des étapes</h1>
		<nav aria-label="Plage d'étapes">
			{#if data.de > 1}<a href="?de={Math.max(1, data.de - 14)}">← 14 précédentes</a>{/if}
			<span>étapes {data.de} à {data.a} sur {data.total} (aujourd'hui : {data.jour})</span>
			{#if data.a < data.total}<a href="?de={data.a + 1}">14 suivantes →</a>{/if}
			<a href="?de={data.jour}">Aujourd'hui</a>
		</nav>
	</header>
	<p class="aide">
		Clique une photo pour la retenir (écrit dans <code>data/photos.json</code>). Une fois tes choix faits, « Appliquer » relance le pipeline (une vingtaine de secondes). Pour un texte à changer, dis-le à Claude.
	</p>

	<div class="barre" class:alerte={modifie}>
		<form method="POST" action="?/appliquer&{plage}" use:enhance={soumettre}>
			<button class="appliquer" disabled={occupe}>{occupe ? 'En cours…' : modifie ? 'Appliquer les choix (à faire)' : 'Appliquer les choix'}</button>
		</form>
		{#if form?.message}<p role="alert">{form.message}</p>{:else if form?.applique && !modifie}<p role="status">Appliqué : cols.json est à jour.</p>{/if}
	</div>

	{#each data.etapes as e (e.numero)}
		<section id="e{e.numero}">
			<h2>
				<span class="n">Étape {e.numero}</span>
				{e.nom}
				<small>{jour(e.date)} · {NIVEAUX[e.niveau]} · {e.massif}{#if e.numero === data.jour}{' '}· AUJOURD'HUI{/if}</small>
			</h2>

			<div class="colonnes">
				<div class="textes">
					{#if e.histoire}<p><strong>Le rétro-pédalage.</strong> {e.histoire}</p>{:else}<p class="manque">Pas de rétro-pédalage.</p>{/if}
					{#if e.anecdote}<p style:white-space="pre-line"><strong>Radio-Tour.</strong> {e.anecdote}</p>{:else}<p class="manque">Pas de Radio-Tour.</p>{/if}
					{#if e.clin}<p><strong>Clin d'œil.</strong> {e.clin}</p>{/if}
					<p class="liens"><a href={e.source} target="_blank" rel="noopener">Page Wikipédia</a></p>
				</div>

				<div class="photos">
					<div class="actuelle">
						{#if e.photo}
							<img src={e.photo.url} alt="Photo actuelle de {e.nom}" />
							<div class="meta">
								<span class="badge">{e.manuelle ? 'Choix manuel' : 'Automatique'}</span>
								<span>{e.photo.auteur}, {e.photo.licence}</span>
								{#if e.manuelle}
									<form method="POST" action="?/oublier&{plage}" use:enhance={soumettre}>
										<input type="hidden" name="id" value={e.id} />
										<button class="lien" disabled={occupe}>Revenir à l'automatique</button>
									</form>
								{/if}
							</div>
						{:else}
							<p class="manque">Aucune photo pour l'instant.</p>
						{/if}
					</div>

					{#if e.candidates.length}
						<ul>
							{#each e.candidates as p (p.fichier)}
								<li class:retenue={p.url === e.photo?.url}>
									<form method="POST" action="?/choisir&{plage}" use:enhance={soumettre}>
										<input type="hidden" name="id" value={e.id} />
										<input type="hidden" name="fichier" value={p.fichier} />
										<button disabled={occupe} title={p.fichier}><img src={p.url} alt={p.fichier} loading="lazy" /></button>
									</form>
									<p class="meta">
										{#each badges(p.labels) as b (b)}<span class="badge">{b}</span>{/each}
										<span>{p.note} · {p.largeur}×{p.hauteur}</span>
									</p>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="manque">Aucune candidate trouvée sur Commons.</p>
					{/if}

					<form class="autre" method="POST" action="?/choisir&{plage}" use:enhance={soumettre}>
						<input type="hidden" name="id" value={e.id} />
						<label>Autre photo Commons <input name="fichier" placeholder="Nom du fichier ou adresse de sa page" size="44" /></label>
						<button disabled={occupe}>Retenir</button>
					</form>
				</div>
			</div>
		</section>
	{/each}
</main>

<style>
	main {
		max-inline-size: 1400px;
		margin-inline: auto;
		padding: 16px 16px 60px;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 24px;
	}
	h1 {
		margin: 0;
		font-style: italic;
		font-weight: 800;
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		color: var(--encre-douce);
	}
	.aide {
		color: var(--encre-douce);
		max-inline-size: 70ch;
	}
	.barre {
		position: sticky;
		inset-block-start: 0;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 6px 10px;
		background: var(--carton);
		border: 1.5px solid var(--filet);
		border-radius: var(--rayon);
	}
	.barre.alerte {
		background: var(--jaune);
		border-color: var(--encre);
	}
	.barre p {
		margin: 0;
	}
	.appliquer {
		min-block-size: 40px;
		padding: 0 16px;
		font-weight: 800;
		color: var(--carton);
		background: var(--encre);
		border: 0;
		border-radius: var(--rayon);
	}
	section {
		margin-block-start: 28px;
		padding-block-start: 14px;
		border-block-start: 2px solid var(--encre);
	}
	h2 {
		margin: 0 0 10px;
		font-style: italic;
		font-weight: 800;
	}
	h2 small {
		display: block;
		font-style: normal;
		font-weight: 600;
		color: var(--discret);
	}
	.n {
		padding: 0 8px;
		color: var(--carton);
		background: var(--encre);
		border-radius: 4px;
	}
	.colonnes {
		display: grid;
		grid-template-columns: minmax(260px, 1fr) minmax(0, 2fr);
		gap: 20px;
		align-items: start;
	}
	@media (max-width: 800px) {
		.colonnes {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.textes p {
		margin: 0 0 10px;
		line-height: 1.4;
	}
	.manque {
		color: var(--rouge);
		font-weight: 600;
	}
	.liens a {
		color: var(--bleu);
	}
	.actuelle img {
		display: block;
		max-inline-size: 460px;
		inline-size: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border: 3px solid var(--encre);
		border-radius: var(--rayon);
	}
	.photos ul {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
		gap: 10px;
	}
	li {
		padding: 5px;
		background: var(--carton);
		border: 1.5px solid var(--filet);
		border-radius: var(--rayon);
	}
	li.retenue {
		border: 3px solid var(--encre);
	}
	li form button {
		display: block;
		inline-size: 100%;
		padding: 0;
		background: none;
		border: 0;
		cursor: pointer;
	}
	li img {
		display: block;
		inline-size: 100%;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		border-radius: 4px;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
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
	.lien {
		padding: 0;
		color: var(--bleu);
		background: none;
		border: 0;
		text-decoration: underline;
		cursor: pointer;
	}
	.autre {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-block-start: 12px;
		font-size: 0.9rem;
	}
	.autre input {
		font: inherit;
		padding: 4px 8px;
	}
</style>
