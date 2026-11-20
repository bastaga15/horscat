<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import ProfilCol from '#lib/ProfilCol.svelte';
	import Recherche from '#lib/Recherche.svelte';
	import { CARTE, LEGENDE } from '#lib/theme.ts';
	import {
		carre,
		chargerPartie,
		chargerStats,
		enregistrerFin,
		sauverPartie,
		textePartage,
		type IndiceClient,
		type Revelation,
		type Stats
	} from '#lib/jeu.ts';

	let { data } = $props();

	let essais = $state<IndiceClient[]>([]);
	let revelation = $state<Revelation | null>(null);
	let stats = $state<Stats | null>(null);
	let pret = $state(false);
	let envoi = $state(false);
	let erreur = $state('');
	let copie = $state(false);
	let resteMs = $state(0);

	const gagne = $derived(essais.some((e) => e.trouve));
	const fini = $derived(revelation !== null);
	const fmt = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
	const dateDuJour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(new Date());

	onMount(() => {
		const p = chargerPartie(data.numero);
		essais = p.essais;
		revelation = p.revelation;
		stats = chargerStats(data.essaisMax);
		pret = true;

		const fin = Date.now() + data.msAvantMinuit;
		const tic = () => (resteMs = Math.max(0, fin - Date.now()));
		tic();
		const t = setInterval(tic, 1000);
		return () => clearInterval(t);
	});

	async function proposer(c: { id: string }) {
		envoi = true;
		erreur = '';
		try {
			const r = await fetch('/api/essai', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ numero: data.numero, id: c.id, rang: essais.length + 1 })
			});
			const res = await r.json().catch(() => null);
			if (!r.ok) throw new Error(res?.message ?? 'Le serveur ne répond pas, réessaie.');
			essais = [...essais, res.indice];
			if (res.revelation) {
				revelation = res.revelation;
				stats = enregistrerFin(data.essaisMax, data.numero, res.indice.trouve, essais.length);
			}
			sauverPartie({ numero: data.numero, essais, revelation });
		} catch (e) {
			erreur = e instanceof Error && e.message !== 'Failed to fetch' ? e.message : 'Pas de réseau, réessaie.';
		} finally {
			envoi = false;
		}
	}

	async function partager() {
		const texte = textePartage(data.numero, essais, data.essaisMax, page.url.origin);
		try {
			if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: texte });
			else {
				await navigator.clipboard.writeText(texte);
				copie = true;
				setTimeout(() => (copie = false), 2500);
			}
		} catch {
			/* partage annulé */
		}
	}

	const sens = ['le nord', 'le nord-est', "l'est", 'le sud-est', 'le sud', 'le sud-ouest', "l'ouest", 'le nord-ouest'];
	const versOu = (cap: number) => sens[Math.round(cap / 45) % 8];
	const couleur = (e: IndiceClient) => ({ '🟩': 'var(--vert)', '🟨': 'var(--jaune)', '🟧': 'var(--orange)', '🟥': 'var(--rouge)' })[carre(e)];
	const hms = (ms: number) =>
		[3_600_000, 60_000, 1000].map((d, i) => String(Math.floor(ms / d) % (i ? 60 : 24)).padStart(2, '0')).join(':');
</script>

<svelte:head>
	<title>HorsCat n°{data.numero} · le jeu des cols</title>
	<meta name="description" content="Chaque jour, un profil de col français. Six essais pour le trouver." />
</svelte:head>

<main>
	<header>
		<img src="/logo.webp" alt="HorsCat" width="520" height="440" />
		<div class="cartouche">
			<p class="numero">Carte n°{data.numero}</p>
			<p class="date">{dateDuJour}</p>
		</div>
	</header>

	<section class="planche" aria-labelledby="titre-col">
		<div class="entete">
			<h1 id="titre-col">{fini && revelation ? revelation.nom : 'Quel est ce col ?'}</h1>
			{#if fini && revelation}
				<p class="sous-titre">{revelation.massif}, depuis {revelation.depart}</p>
			{/if}
			<dl>
				<div><dt>Distance</dt><dd>{fmt(data.stats.km)} km</dd></div>
				<div><dt>Dénivelé</dt><dd>{data.stats.dPlus} m</dd></div>
				<div><dt>Pente moyenne</dt><dd>{fmt(data.stats.penteMoy)} %</dd></div>
				<div><dt>Max sur 1 km</dt><dd>{fmt(data.stats.penteMax ?? 0)} %</dd></div>
			</dl>
		</div>
		{#key fini}
			{#if fini && revelation}
				<ProfilCol
					profil={data.profil.map((z) => z + revelation!.piedAltitude)}
					mode="revele"
					altitude={revelation.altitude}
					label={revelation.nom}
				/>
			{:else}
				<ProfilCol profil={data.profil} mode="jeu" label="Profil du col mystère" />
			{/if}
		{/key}
		<ul class="legende" aria-label="Légende des pentes">
			{#each CARTE.rampe as c, i (i)}
				<li><span style:background={c}></span>{LEGENDE[i]}</li>
			{/each}
		</ul>
	</section>

	{#if pret}
		{#if !fini}
			<section class="jeu" aria-label="Ton essai">
				<p class="compteur">
					Essai {essais.length + 1} sur {data.essaisMax}
					<span aria-hidden="true">
						{#each Array(data.essaisMax) as _, i (i)}<span class="pic" class:utilise={i < essais.length}>▲</span>{/each}
					</span>
				</p>
				<Recherche cols={data.cols} exclus={essais.map((e) => e.id)} desactive={envoi} onchoix={proposer} />
				{#if erreur}<p class="erreur" role="alert">{erreur}</p>{/if}
			</section>
		{:else}
			<section class="fin" aria-live="polite">
				<h2>{gagne ? (essais.length === 1 ? 'Du premier coup !' : `Trouvé en ${essais.length} essais`) : 'Raté pour aujourd’hui'}</h2>
				<p>
					{#if gagne}{revelation?.nom}, {revelation?.altitude} m.{:else}C'était {revelation?.nom} ({revelation?.altitude} m).{/if}
					<a href={revelation?.source} target="_blank" rel="noopener">Sa fiche Wikipédia</a>
				</p>
				<div class="actions">
					<button class="partager" onclick={partager}>{copie ? 'Copié, à toi de le coller !' : 'Partager mon score'}</button>
				</div>
				<p class="prochain">Prochain col dans <strong>{hms(resteMs)}</strong></p>
				{#if stats}
					<dl class="stats">
						<div><dt>Parties</dt><dd>{stats.jouees}</dd></div>
						<div><dt>Victoires</dt><dd>{stats.jouees ? Math.round((stats.gagnees / stats.jouees) * 100) : 0} %</dd></div>
						<div><dt>Série</dt><dd>{stats.serie}</dd></div>
						<div><dt>Record</dt><dd>{stats.meilleureSerie}</dd></div>
					</dl>
				{/if}
			</section>
		{/if}

		{#if essais.length}
			<ol class="essais" aria-label="Tes essais">
				{#each essais as e, i (e.id)}
					<li class:trouve={e.trouve}>
						<span class="pastille" style:background={couleur(e)} aria-hidden="true"></span>
						<span class="nom"><span class="rang">{i + 1}.</span> {e.nom}</span>
						{#if e.trouve}
							<span class="bravo">C'est lui !</span>
						{:else}
							<span class="dist">{e.distanceKm} km</span>
							<span class="boussole" role="img" aria-label="Le bon col est vers {versOu(e.cap)}">
								<svg viewBox="-12 -12 24 24" width="26" height="26" style:transform="rotate({e.cap}deg)">
									<circle r="11" fill="none" stroke="currentColor" stroke-width="1" opacity="0.35" />
									<path d="M0,-9 L5,4 L0,1.5 L-5,4 Z" fill="currentColor" />
								</svg>
							</span>
							<span class="alt">
								{#if e.ecartAltitude === 0}Le bon col est à la même altitude{:else}{e.ecartAltitude > 0 ? '▲' : '▼'} Le bon col est {Math.abs(e.ecartAltitude)} m {e.ecartAltitude > 0 ? 'plus haut' : 'plus bas'}{/if}
							</span>
							{#if e.memeMassif}<span class="massif">Bon massif</span>{/if}
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
	{/if}

	<details class="regles">
		<summary>Comment jouer</summary>
		<p>Un col français par jour, tiré du Tour de France. Tu as six essais pour le trouver à partir de son profil.</p>
		<p>
			Après chaque essai : la distance jusqu'au bon col, la direction à suivre (la flèche pointe vers lui) et s'il est plus haut ou plus bas
			que ta proposition.
		</p>
		<p>Le profil est celui du versant le plus difficile. Les altitudes sont comptées depuis le pied.</p>
	</details>

	<footer>
		<p>Données : © contributeurs OpenStreetMap (ODbL), altimétrie © IGN, Wikipédia (CC BY-SA).</p>
	</footer>
</main>

<style>
	main {
		max-inline-size: 760px;
		margin-inline: auto;
		padding: 12px 16px 48px;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		margin-block-end: 12px;
	}
	header img {
		block-size: clamp(84px, 18vw, 120px);
		inline-size: auto;
		mix-blend-mode: multiply; /* le fond blanc du logo se fond dans le papier */
	}
	.cartouche {
		padding: 8px 14px;
		border: 2px solid var(--encre);
		border-radius: 4px;
		background: var(--carton);
		text-align: end;
		box-shadow: 3px 3px 0 var(--encre);
	}
	.cartouche p {
		margin: 0;
	}
	.numero {
		font-weight: 800;
		font-style: italic;
		font-size: 1.25rem;
		line-height: 1.1;
	}
	.date {
		color: var(--discret);
		font-size: 0.9rem;
	}

	.planche {
		background: var(--papier);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		overflow: hidden;
		box-shadow: 0 1px 0 var(--filet), 0 18px 40px -24px oklch(0.3 0.05 60 / 0.45);
	}
	.entete {
		padding: 18px 18px 4px;
	}
	h1 {
		margin: 0;
		font-size: clamp(1.9rem, 6vw, 2.6rem);
		font-weight: 800;
		font-style: italic;
		line-height: 1;
		letter-spacing: -0.01em;
	}
	.sous-titre {
		margin: 6px 0 0;
		color: var(--encre-douce);
		font-weight: 500;
	}
	.entete dl {
		display: grid;
		grid-template-columns: repeat(4, auto);
		justify-content: start;
		gap: 4px 24px;
		margin: 14px 0 0;
	}
	dt {
		font-size: 0.8rem;
		color: var(--discret);
	}
	dd {
		margin: 0;
		font-size: 1.3rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 480px) {
		.entete dl {
			grid-template-columns: repeat(2, auto);
		}
	}
	.legende {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		margin: 0;
		padding: 2px 18px 14px;
		font-size: 0.8rem;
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

	.jeu {
		margin-block-start: 22px;
	}
	.compteur {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin: 0 0 8px;
		font-weight: 700;
	}
	.pic {
		margin-inline-start: 3px;
		color: var(--filet);
	}
	.pic.utilise {
		color: var(--encre);
	}
	.erreur {
		margin: 10px 0 0;
		color: var(--rouge);
		font-weight: 600;
	}

	.essais {
		list-style: none;
		margin: 18px 0 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.essais li {
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		grid-template-areas: 'pastille nom dist boussole' 'pastille alt alt alt';
		align-items: center;
		gap: 2px 12px;
		padding: 10px 14px;
		background: var(--carton);
		border: 1px solid var(--filet);
		border-radius: var(--rayon);
		animation: arrivee 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.essais li.trouve {
		border: 2px solid var(--vert);
		background: oklch(0.95 0.05 145);
	}
	.pastille {
		grid-area: pastille;
		inline-size: 14px;
		block-size: 14px;
		border-radius: 50%;
		align-self: start;
		margin-block-start: 6px;
	}
	.nom {
		grid-area: nom;
		font-weight: 700;
		font-size: 1.1rem;
	}
	.rang {
		color: var(--discret);
		font-weight: 500;
	}
	.dist {
		grid-area: dist;
		font-weight: 800;
		font-size: 1.1rem;
		font-variant-numeric: tabular-nums;
	}
	.boussole {
		grid-area: boussole;
		display: grid;
		color: var(--encre);
	}
	.boussole svg {
		transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.alt {
		grid-area: alt;
		color: var(--encre-douce);
		font-size: 0.95rem;
	}
	.massif {
		grid-column: 2 / -1;
		justify-self: start;
		padding: 1px 8px;
		font-size: 0.8rem;
		font-weight: 700;
		background: var(--jaune);
		border-radius: 999px;
	}
	.bravo {
		grid-column: 3 / -1;
		font-weight: 800;
		font-style: italic;
		color: oklch(0.42 0.12 148);
	}
	@keyframes arrivee {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}

	.fin {
		margin-block-start: 22px;
		padding: 18px;
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
	}
	.fin h2 {
		margin: 0;
		font-size: 1.8rem;
		font-weight: 800;
		font-style: italic;
		line-height: 1.1;
	}
	.fin > p {
		margin: 6px 0 0;
	}
	.fin a {
		color: var(--bleu);
		font-weight: 600;
	}
	.actions {
		margin-block: 16px 10px;
	}
	.partager {
		inline-size: 100%;
		min-block-size: 54px;
		font-size: 1.25rem;
		font-weight: 800;
		font-style: italic;
		color: var(--encre);
		background: var(--jaune);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		box-shadow: 3px 3px 0 var(--encre);
	}
	.partager:active {
		transform: translate(2px, 2px);
		box-shadow: 1px 1px 0 var(--encre);
	}
	.prochain {
		color: var(--encre-douce);
	}
	.prochain strong {
		font-variant-numeric: tabular-nums;
		color: var(--encre);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
		margin: 14px 0 0;
		padding-block-start: 14px;
		border-block-start: 1px solid var(--filet);
		text-align: center;
	}

	.regles {
		margin-block-start: 28px;
		color: var(--encre-douce);
	}
	.regles summary {
		cursor: pointer;
		font-weight: 700;
		color: var(--encre);
		min-block-size: 44px;
		display: flex;
		align-items: center;
	}
	.regles p {
		margin: 0 0 8px;
		max-inline-size: 65ch;
	}
	footer {
		margin-block-start: 24px;
		font-size: 0.8rem;
		color: var(--discret);
	}

	@media (prefers-reduced-motion: reduce) {
		.essais li,
		.boussole svg {
			animation: none;
			transition: none;
		}
	}
</style>
