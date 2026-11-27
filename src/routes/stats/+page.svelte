<!-- Tableau de bord du créateur : visites, parties, durées, indices, partages, origines. Voir lib/server/tableau.ts. -->
<script lang="ts">
	import { duree, pourcent, type Barre } from '#lib/tableau.ts';

	let { data } = $props();
	const t = $derived(data.tableau);

	const PERIODES = [
		['jour', '24 h'],
		['semaine', '7 jours'],
		['mois', '30 jours'],
		['tout', 'Tout']
	];
	const n = (v: number) => v.toLocaleString('fr-FR');
	const regions = new Intl.DisplayNames(['fr'], { type: 'region' });
	const NIVEAUX = ['', 'Facile', 'Moyen', 'Expert'];
	const nomPays = (code: string) => (code.length === 2 ? (regions.of(code) ?? code) : code);
	const nomAppareil = (a: string) => ({ mobile: 'Mobile', ordinateur: 'Ordinateur' })[a] ?? 'Inconnu';
	const jourCourt = (j: string) => new Date(`${j}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });

	const entonnoir = $derived(
		t
			? [
					{ nom: 'Visites du jeu', n: t.totaux.visitesJeu, note: '' },
					{ nom: 'Parties commencées', n: t.totaux.debuts, note: `${pourcent(t.totaux.debuts, t.totaux.visitesJeu)} des visites` },
					{ nom: 'Parties finies', n: t.totaux.fins, note: `${pourcent(t.totaux.fins, t.totaux.debuts)} des parties commencées` },
					{ nom: 'Cols trouvés', n: t.totaux.trouves, note: `${pourcent(t.totaux.trouves, t.totaux.fins)} des parties finies` },
					{ nom: 'Scores partagés', n: t.totaux.partages, note: `${pourcent(t.totaux.partages, t.totaux.fins)} des parties finies` }
				]
			: []
	);
	const maxEntonnoir = $derived(Math.max(1, ...entonnoir.map((e) => e.n)));

	const issues = $derived(
		t
			? [
					{ nom: 'Trouvé en 1 essai', n: t.victoires[0], gris: false },
					{ nom: 'Trouvé en 2 essais', n: t.victoires[1], gris: false },
					{ nom: 'Trouvé en 3 essais', n: t.victoires[2], gris: false },
					{ nom: 'Voiture-balai', n: t.totaux.abandons, gris: true },
					{ nom: 'Hors délais', n: Math.max(0, t.totaux.fins - t.totaux.trouves - t.totaux.abandons), gris: true }
				]
			: []
	);

	const maxVisites = $derived(t ? Math.max(1, ...t.parJour.map((j) => j.visites), ...t.parJour.map((j) => j.debuts)) : 1);
	const pas = $derived(t ? Math.ceil(t.parJour.length / 7) : 1);
	const vide = $derived(t ? t.totaux.visites === 0 && t.totaux.debuts === 0 : true);
</script>

<svelte:head>
	<title>Tableau de bord · HorsCat</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet barres(liste: { nom: string; n: number; gris?: boolean }[], total: number, libelle: (nom: string) => string = (x) => x)}
	{#if liste.length === 0}
		<p class="rien">Rien sur cette période.</p>
	{:else}
		<ul class="barres">
			{#each liste as b (b.nom)}
				<li>
					<span class="nom">{libelle(b.nom)}</span>
					<span class="piste" aria-hidden="true"><span class="rempli" class:gris={b.gris} style:inline-size="{(100 * b.n) / Math.max(1, total)}%" style:min-inline-size={b.n ? '2px' : '0'}></span></span>
					<span class="valeur">{n(b.n)}</span>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet histo(liste: Barre[])}
	<ul class="histo">
		{#each liste as b (b.nom)}
			<li>
				<span class="valeur">{n(b.n)}</span>
				<span class="colonne" style:--p={b.n / Math.max(1, ...liste.map((x) => x.n))}></span>
				<span class="nom">{b.nom}</span>
			</li>
		{/each}
	</ul>
{/snippet}

<main>
	<header>
		<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour au jeu" width="520" height="440" /></a>
		<div>
			<h1>Tableau de bord</h1>
			<p class="note">Une visite n'est pas une personne : quelqu'un qui revient dix fois compte dix visites.</p>
		</div>
		<nav aria-label="Période">
			{#each PERIODES as [cle, nom] (cle)}
				<a href="?periode={cle}" aria-current={data.cle === cle ? 'page' : undefined}>{nom}</a>
			{/each}
		</nav>
	</header>

	{#if data.erreur}
		<p class="alerte" role="alert">La base ne répond pas. Réessaie dans un instant, ou regarde les journaux du projet dans Vercel.</p>
	{:else if !t}
		<p class="alerte">Base non connectée : la variable DATABASE_URL manque.</p>
	{:else if vide}
		<p class="alerte">Aucun événement sur cette période.</p>
	{:else}
		<div class="tableau">
			<div class="col">
				<section class="bloc entonnoir-bloc" aria-labelledby="h-entonnoir">
					<h2 id="h-entonnoir">Du visiteur au partage</h2>
					<ul class="barres entonnoir">
						{#each entonnoir as e (e.nom)}
							<li>
								<span class="nom">{e.nom}</span>
								<span class="piste" aria-hidden="true"><span class="rempli" style:inline-size="{(100 * e.n) / maxEntonnoir}%" style:min-inline-size={e.n ? '2px' : '0'}></span></span>
								<span class="valeur">{n(e.n)}</span>
								<span class="sous">{e.note}</span>
							</li>
						{/each}
					</ul>
				</section>

				<dl class="chiffres">
					<div>
						<dt>Réussite</dt>
						<dd>{pourcent(t.totaux.trouves, t.totaux.fins)}</dd>
						<dd class="sous">des parties finies</dd>
					</div>
					<div>
						<dt>Durée médiane</dt>
						<dd>{duree(t.totaux.dureeMediane)}</dd>
						<dd class="sous">classique {duree(t.totaux.dureeClassique)} · gruppetto {duree(t.totaux.dureeFacile)}</dd>
					</div>
					<div>
						<dt>Parties avec un indice</dt>
						<dd>{pourcent(t.totaux.finsAvecIndice, t.totaux.fins)}</dd>
						<dd class="sous">{n(t.totaux.finsAvecIndice)} sur {n(t.totaux.fins)}</dd>
					</div>
					<div>
						<dt>Gruppetto</dt>
						<dd>{pourcent(t.totaux.finsFacile, t.totaux.fins)}</dd>
						<dd class="sous">des parties finies</dd>
					</div>
				</dl>

				<section class="bloc" aria-labelledby="h-issues">
					<h2 id="h-issues">Comment ça se termine</h2>
					{@render barres(issues, Math.max(1, t.totaux.fins))}
				</section>
			</div>

			<div class="col">
				{#if t.parJour.length > 1}
					<section class="bloc jours-bloc" aria-labelledby="h-jours">
						<h2 id="h-jours">Jour par jour</h2>
						<p class="legende">
							<span><i class="sw visite"></i>Visites du jeu</span>
							<span><i class="sw partie"></i>Parties commencées</span>
						</p>
						<div class="jours" role="img" aria-label="Visites et parties commencées par jour, détail dans le tableau ci-dessous">
							{#each t.parJour as j (j.jour)}
								<div class="jour" title="{jourCourt(j.jour)} : {j.visites} visites, {j.debuts} parties commencées">
									<span class="v" style:block-size="{j.visites ? Math.max(2, (100 * j.visites) / maxVisites) : 0}%"></span>
									<span class="d" style:block-size="{j.debuts ? Math.max(2, (100 * j.debuts) / maxVisites) : 0}%"></span>
								</div>
							{/each}
						</div>
						<div class="axe" aria-hidden="true">
							{#each t.parJour as j, i (j.jour)}
								<span>{i % pas === 0 ? jourCourt(j.jour) : ''}</span>
							{/each}
						</div>
						<details>
							<summary>Voir le tableau</summary>
							<table>
								<thead><tr><th scope="col">Jour</th><th scope="col">Visites</th><th scope="col">Commencées</th><th scope="col">Finies</th></tr></thead>
								<tbody>
									{#each [...t.parJour].reverse() as j (j.jour)}
										<tr><th scope="row">{jourCourt(j.jour)}</th><td>{n(j.visites)}</td><td>{n(j.debuts)}</td><td>{n(j.fins)}</td></tr>
									{/each}
								</tbody>
							</table>
						</details>
					</section>
				{/if}

				<section class="bloc etapes-bloc" aria-labelledby="h-etapes">
					<h2 id="h-etapes">Étape par étape</h2>
					{#if t.parEtape.length === 0}
						<p class="rien">Rien sur cette période.</p>
					{:else}
						<div class="defile">
							<table>
								<thead>
									<tr><th scope="col">Étape</th><th scope="col">Col</th><th scope="col">Niveau</th><th scope="col">Débuts</th><th scope="col">Finies</th><th scope="col">Trouvées</th><th scope="col">Durée</th><th scope="col">Indices</th></tr>
								</thead>
								<tbody>
									{#each t.parEtape as e (e.numero)}
										<tr>
											<th scope="row">{e.numero}</th>
											<td class="gauche">{e.nom}</td>
											<td class="niveau" title={NIVEAUX[e.niveau]}><span class="sr-only">{NIVEAUX[e.niveau]}</span><span aria-hidden="true">{'▲'.repeat(e.niveau)}<span class="vide">{'▲'.repeat(3 - e.niveau)}</span></span></td>
											<td>{n(e.debuts)}</td>
											<td>{n(e.fins)}</td>
											<td>{pourcent(e.trouves, e.fins)}</td>
											<td>{duree(e.duree)}</td>
											<td>{e.indices === null ? 'n/a' : e.indices.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<p class="legende aide">Débuts : parties commencées. Indices : moyenne par partie finie.</p>
					{/if}
				</section>
			</div>

			<div class="col">
				<section class="bloc" aria-labelledby="h-indices">
					<h2 id="h-indices">Oreillette : indices pris</h2>
					{@render barres(t.indices, Math.max(1, t.totaux.fins))}
					<p class="legende aide">Sur {n(t.totaux.fins)} parties finies. Une partie peut en prendre plusieurs.</p>
				</section>
				<section class="bloc" aria-labelledby="h-origines">
					<h2 id="h-origines">D'où viennent les visites</h2>
					{@render barres(t.origines.slice(0, 4), Math.max(1, t.totaux.visitesJeu))}
					<p class="legende aide">« (direct) » : lien tapé, favori ou application qui ne dit pas d'où elle vient.</p>
				</section>
				<section class="bloc" aria-labelledby="h-appareils">
					<h2 id="h-appareils" class="masque-bureau">Appareils et pays</h2>
					<div class="deux">
						<div>
							<h3>Appareils</h3>
							{@render barres(t.appareils, Math.max(1, t.totaux.visitesJeu), nomAppareil)}
						</div>
						<div>
							<h3>Pays</h3>
							{@render barres(t.pays.slice(0, 4), Math.max(1, t.totaux.visitesJeu), nomPays)}
						</div>
					</div>
				</section>
				<section class="bloc" aria-labelledby="h-series">
					<h2 id="h-series">Jours en jaune</h2>
					{@render histo(t.series)}
					<p class="legende aide">Série des joueurs après leur partie du jour en classique : 0 = série perdue.</p>
				</section>
			</div>
		</div>
	{/if}
</main>

<style>
	main {
		display: grid;
		grid-template-columns: minmax(0, 1fr); /* sans cela, le tableau élargit toute la page sur téléphone */
		gap: 14px;
		max-inline-size: 1100px;
		margin-inline: auto;
		padding: 10px 16px 48px;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 20px;
	}
	.accueil {
		display: flex;
	}
	header img {
		block-size: 72px;
		inline-size: auto;
		mix-blend-mode: multiply;
	}
	h1 {
		margin: 0;
		font-size: clamp(1.8rem, 5vw, 2.4rem);
		font-weight: 800;
		font-style: italic;
		line-height: 1;
	}
	.note {
		margin: 4px 0 0;
		font-size: 0.9rem;
		color: var(--discret);
	}
	nav {
		display: flex;
		margin-inline-start: auto;
		padding: 3px;
		background: var(--papier-fonce);
		border: 1.5px solid var(--encre);
		border-radius: 999px;
	}
	nav a {
		min-block-size: 36px;
		display: inline-flex;
		align-items: center;
		padding: 0 14px;
		font-weight: 700;
		color: var(--encre-douce);
		text-decoration: none;
		border-radius: 999px;
	}
	nav a[aria-current='page'] {
		color: var(--carton);
		background: var(--encre);
	}
	.alerte,
	.rien {
		margin: 0;
		color: var(--encre-douce);
	}
	.alerte {
		padding: 24px 0;
	}

	.bloc {
		padding: 14px 16px 16px;
		background: var(--carton);
		border: 1.5px solid var(--filet);
		border-radius: var(--rayon);
	}
	h2 {
		margin: 0 0 10px;
		font-size: 1.1rem;
		font-weight: 800;
		font-style: italic;
	}
	h3 {
		margin: 12px 0 6px;
		font-size: 0.85rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--discret);
	}
	h3:first-of-type {
		margin-block-start: 0;
	}
	/* trois colonnes sur grand écran (voir plus bas), une seule pile ailleurs */
	.tableau {
		display: grid;
		grid-template-columns: minmax(0, 1fr); /* sans cela, le tableau des étapes élargit la page sur téléphone */
		gap: 14px;
	}
	.col {
		display: contents;
	}
	.deux {
		display: grid;
		gap: 0 20px;
	}
	.legende {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		margin: 10px 0 0;
		font-size: 0.85rem;
		color: var(--discret);
	}
	.legende span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	/* barres horizontales : un nom, une piste, un chiffre ; une seule teinte, tronc de la rampe de pente */
	.barres {
		display: grid;
		gap: 8px;
		margin: 0 0 6px;
		padding: 0;
		list-style: none;
	}
	.barres li {
		display: grid;
		grid-template-columns: minmax(7rem, 11rem) 1fr 4.5rem;
		align-items: center;
		gap: 4px 12px;
	}
	.nom {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.piste {
		display: block;
		block-size: 12px;
		background: oklch(0.93 0.025 80);
		border-radius: 3px;
	}
	.rempli {
		display: block;
		block-size: 100%;
		background: oklch(0.52 0.12 48);
		border-radius: 0 3px 3px 0;
	}
	.rempli.gris {
		background: oklch(0.72 0.035 70);
	}
	.valeur {
		font-weight: 700;
		text-align: end;
		font-variant-numeric: tabular-nums;
	}
	.sous {
		grid-column: 2 / -1;
		margin-block-start: -4px;
		font-size: 0.82rem;
		color: var(--discret);
	}
	.entonnoir .piste {
		block-size: 18px;
	}
	/* séries : histogramme (catégories ordonnées), colonnes fines */
	.histo {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.histo li {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		gap: 2px;
		font-size: 0.85rem;
	}
	.histo .colonne {
		inline-size: 60%;
		block-size: calc(var(--p) * 56px);
		min-block-size: 2px;
		background: oklch(0.52 0.12 48);
		border-radius: 3px 3px 0 0;
	}
	.histo .nom {
		font-weight: 600;
		text-align: center;
		white-space: nowrap;
	}
	.histo .valeur {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	/* chiffres clés : une liste de définitions, pas de grosses tuiles */
	.chiffres {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
		gap: 10px 24px;
		margin: 0;
		padding: 4px 16px;
	}
	.chiffres dt {
		font-size: 0.85rem;
		color: var(--discret);
	}
	.chiffres dd {
		margin: 0;
		font-size: 1.7rem;
		font-weight: 800;
		font-style: italic;
		line-height: 1.15;
	}
	.chiffres dd.sous {
		margin: 0;
		font-size: 0.82rem;
		font-style: normal;
		font-weight: 400;
	}

	/* jour par jour : visites en clair derrière, parties commencées en foncé devant */
	.sw {
		display: inline-block;
		inline-size: 12px;
		block-size: 12px;
		border-radius: 2px;
	}
	.sw.visite,
	.jour .v {
		background: oklch(0.86 0.06 78);
	}
	.sw.partie,
	.jour .d {
		background: oklch(0.45 0.1 48);
	}
	.jours {
		display: flex;
		align-items: flex-end;
		gap: 3px;
		block-size: 150px;
		margin-block-start: 8px;
		border-block-end: 1px solid var(--filet);
	}
	.jour {
		position: relative;
		flex: 1;
		block-size: 100%;
		min-inline-size: 0;
	}
	.jour .v,
	.jour .d {
		position: absolute;
		inset-block-end: 0;
		display: block;
		border-radius: 3px 3px 0 0;
	}
	.jour .v {
		inset-inline: 0;
	}
	.jour .d {
		inset-inline: 26%;
	}
	.axe {
		display: flex;
		gap: 3px;
		margin-block-start: 4px;
		font-size: 0.75rem;
		color: var(--discret);
	}
	.axe span {
		flex: 1;
		min-inline-size: 0;
		overflow: visible;
		white-space: nowrap;
	}

	details {
		margin-block-start: 12px;
	}
	summary {
		cursor: pointer;
		font-weight: 600;
		color: var(--encre-douce);
	}
	.defile {
		overflow-x: auto;
	}
	table {
		inline-size: 100%;
		margin-block-start: 8px;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 6px 10px;
		text-align: end;
		white-space: nowrap;
		border-block-end: 1px solid var(--filet);
	}
	thead th {
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--discret);
	}
	tbody th {
		font-weight: 700;
	}
	td.gauche {
		text-align: start;
	}
	td.niveau {
		color: var(--encre-douce);
		white-space: nowrap;
	}
	td.niveau .vide {
		color: var(--filet);
	}
	thead th:nth-child(2),
	thead th:nth-child(3) {
		text-align: start;
	}

	/* ordre de lecture quand tout est empilé (téléphone, petit écran) */
	@media (max-width: 1099px), (max-height: 639px) {
		.entonnoir-bloc { order: 1; }
		.chiffres { order: 2; }
		.jours-bloc { order: 3; }
		.tableau :global(section:not(.entonnoir-bloc):not(.jours-bloc):not(.etapes-bloc)) { order: 4; }
		.etapes-bloc { order: 5; }
		.deux { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}

	@media (max-width: 560px) {
		.barres li {
			grid-template-columns: 1fr 4.5rem;
		}
		.piste {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.sous {
			grid-column: 1 / -1;
			grid-row: 3;
			margin-block-start: 0;
		}
		nav {
			margin-inline-start: 0;
		}
		.deux {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* grand écran : tout le tableau de bord tient dans la fenêtre, sans défiler (vérifié à 1366×650) */
	@media (min-width: 1100px) and (min-height: 640px) {
		main {
			grid-template-rows: auto minmax(0, 1fr);
			block-size: 100dvh;
			box-sizing: border-box;
			max-inline-size: 1500px;
			gap: 8px;
			padding: 8px 16px;
			overflow: hidden;
		}
		header {
			flex-wrap: nowrap;
		}
		header img {
			block-size: 46px;
		}
		h1 {
			font-size: 1.7rem;
		}
		.note {
			margin-block-start: 2px;
			font-size: 0.82rem;
		}
		nav a {
			min-block-size: 30px;
		}
		.tableau {
			grid-template-columns: 1fr 1.25fr 1fr;
			gap: 10px;
			min-block-size: 0;
		}
		.col {
			display: flex;
			flex-direction: column;
			gap: 6px;
			min-block-size: 0;
		}
		.bloc {
			padding: 6px 12px 8px;
		}
		h2 {
			margin-block-end: 4px;
			font-size: 1rem;
		}
		h3 {
			margin-block: 0 4px;
			font-size: 0.75rem;
		}
		.barres {
			gap: 3px;
			margin: 0;
		}
		.barres li {
			grid-template-columns: minmax(6.5rem, 9rem) 1fr 3rem;
			gap: 0 10px;
			font-size: 0.9rem;
		}
		.entonnoir li {
			grid-template-columns: minmax(8rem, 10rem) 1fr 3rem;
		}
		.piste {
			block-size: 9px;
		}
		.entonnoir .piste {
			block-size: 12px;
		}
		.sous {
			grid-column: 2 / -1;
			grid-row: auto;
			margin: 0;
			font-size: 0.75rem;
			line-height: 1.1;
		}
		.deux {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.deux .barres li {
			grid-template-columns: minmax(4.4rem, auto) 1fr 2.4rem;
			gap: 0 6px;
		}
		.masque-bureau {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		.histo .colonne {
			block-size: calc(var(--p) * 36px);
		}
		.aide,
		details {
			display: none;
		}
		.chiffres {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 6px 16px;
			padding: 2px 12px;
		}
		.chiffres dt {
			font-size: 0.8rem;
		}
		.chiffres dd {
			font-size: 1.35rem;
		}
		.chiffres dd.sous {
			font-size: 0.75rem;
		}
		.jours-bloc,
		.etapes-bloc {
			display: flex;
			flex-direction: column;
			min-block-size: 0;
		}
		.jours-bloc {
			flex: 1 1 0;
		}
		.etapes-bloc {
			flex: 1 1 0;
		}
		.jours-bloc .legende {
			margin: 0;
			font-size: 0.8rem;
		}
		.jours {
			flex: 1;
			block-size: auto;
			min-block-size: 60px;
		}
		.defile {
			flex: 1;
			min-block-size: 0;
			overflow: auto;
		}
		table {
			margin: 0;
			font-size: 0.88rem;
		}
		th,
		td {
			padding: 3px 6px;
		}
		thead th {
			position: sticky;
			inset-block-start: 0;
			background: var(--carton);
		}
		td.gauche {
			max-inline-size: 11rem;
			overflow: hidden;
			text-overflow: ellipsis;
		}
	}
</style>
