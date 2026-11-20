<!-- Une partie complète (col du jour ou archive). Les données viennent de donneesJeu() côté serveur. -->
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
		effacerPartie,
		enregistrerFin,
		sauverPartie,
		textePartage,
		type Bonus,
		type IndiceClient,
		type Revelation,
		type Stats
	} from '#lib/jeu.ts';

	type Donnees = {
		numero: number;
		date: string;
		aujourdhui: boolean;
		essaisMax: number;
		nbIndices: number;
		msAvantMinuit: number;
		profil: number[];
		stats: { km: number; dPlus: number; penteMoy: number; penteMax: number | null };
		cols: { id: string; nom: string; massif: string }[];
	};
	let { data }: { data: Donnees } = $props();

	let essais = $state<IndiceClient[]>([]);
	let bonus = $state<Bonus[]>([]);
	let revelation = $state<Revelation | null>(null);
	let stats = $state<Stats | null>(null);
	let pret = $state(false);
	let envoi = $state(false);
	let erreur = $state('');
	let copie = $state(false);
	let confirmeAbandon = $state(false);
	let resteMs = $state(0);

	const gagne = $derived(essais.some((e) => e.trouve));
	const fini = $derived(revelation !== null);
	const abandon = $derived(fini && !gagne && essais.length < data.essaisMax);
	const fmt = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
	const dateCarte = $derived(new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${data.date}T12:00:00Z`)).replace(/^1 /, '1er '));

	onMount(() => {
		const p = chargerPartie(data.numero);
		essais = p.essais;
		bonus = p.bonus;
		revelation = p.revelation;
		stats = chargerStats(data.essaisMax);
		pret = true;

		const fin = Date.now() + data.msAvantMinuit;
		const tic = () => (resteMs = Math.max(0, fin - Date.now()));
		tic();
		const t = setInterval(tic, 1000);
		return () => clearInterval(t);
	});

	const sauver = () => sauverPartie({ numero: data.numero, essais, bonus, revelation });

	/** Appel à l'API du jeu ; lève une erreur lisible par le joueur. */
	async function appel(route: string, corps: object) {
		envoi = true;
		erreur = '';
		try {
			const r = await fetch(`/api/${route}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ numero: data.numero, ...corps })
			});
			const res = await r.json().catch(() => null);
			if (!r.ok) throw new Error(res?.message ?? 'Le serveur ne répond pas, réessaie.');
			return res;
		} catch (e) {
			erreur = e instanceof Error && e.message !== 'Failed to fetch' ? e.message : 'Pas de réseau, réessaie.';
			return null;
		} finally {
			envoi = false;
		}
	}

	function terminer(r: Revelation, trouve: boolean) {
		revelation = r;
		// seules les parties du jour comptent ; une archive affiche les stats sans les modifier
		stats = data.aujourdhui ? enregistrerFin(data.essaisMax, data.numero, trouve, essais.length) : chargerStats(data.essaisMax);
	}

	function rejouer() {
		effacerPartie(data.numero);
		essais = [];
		bonus = [];
		revelation = null;
		erreur = '';
	}

	async function proposer(c: { id: string }) {
		const res = await appel('essai', { id: c.id, rang: essais.length + 1 });
		if (!res) return;
		essais = [...essais, res.indice];
		if (res.revelation) terminer(res.revelation, res.indice.trouve);
		sauver();
	}

	async function demanderIndice() {
		const res = await appel('indice', { rang: bonus.length + 1 });
		if (!res) return;
		bonus = [...bonus, res];
		sauver();
	}

	async function abandonner() {
		if (!confirmeAbandon) {
			confirmeAbandon = true;
			setTimeout(() => (confirmeAbandon = false), 4000);
			return;
		}
		const res = await appel('abandon', {});
		if (!res) return;
		terminer(res.revelation, false);
		sauver();
	}

	async function partager() {
		const texte = textePartage(data.numero, essais, data.essaisMax, bonus.length, page.url.origin);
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
	const titreFin = $derived(
		gagne ? (essais.length === 1 ? 'Du premier coup !' : `Trouvé en ${essais.length} essais`) : abandon ? 'Abandon' : 'Raté pour aujourd’hui'
	);
</script>

<svelte:head>
	<title>HorsCat n°{data.numero}{data.aujourdhui ? '' : ` · archive du ${dateCarte}`} · le jeu des cols</title>
	<meta name="description" content="Chaque jour, un profil de col français. Trois essais pour le trouver." />
</svelte:head>

<div class="ecran">
	<header>
		<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour au col du jour" width="520" height="440" /></a>
		<nav class="tete-droite" aria-label="Navigation">
			{#if !data.aujourdhui}<a class="lien" href="/">Col du jour</a>{/if}
			<a class="lien" href="/archives">Archives</a>
			<button class="lien" popovertarget="regles">Règles</button>
			<div class="cartouche" class:archive={!data.aujourdhui}>
				<p class="numero">Carte n°{data.numero}</p>
				<p class="date">{data.aujourdhui ? dateCarte : `Archive du ${dateCarte}`}</p>
			</div>
		</nav>
	</header>

	<section class="planche" aria-labelledby="titre-col">
		<div class="entete">
			<h1 id="titre-col">{revelation ? revelation.nom : 'Quel est ce col ?'}</h1>
			{#if revelation}
				<p class="sous-titre">{revelation.massif}, depuis {revelation.depart}</p>
			{/if}
			<dl class="chiffres">
				<div><dt>Distance</dt><dd>{fmt(data.stats.km)} km</dd></div>
				<div><dt>Dénivelé</dt><dd>{data.stats.dPlus} m</dd></div>
				<div><dt>Pente moyenne</dt><dd>{fmt(data.stats.penteMoy)} %</dd></div>
				<div><dt>Max sur 1 km</dt><dd>{fmt(data.stats.penteMax ?? 0)} %</dd></div>
			</dl>
			{#if bonus.length && !revelation}
				<ul class="bonus" aria-label="Indices obtenus">
					{#each bonus as b (b.libelle)}<li><span>{b.libelle}</span> {b.valeur}</li>{/each}
				</ul>
			{/if}
		</div>
		<div class="zone-profil">
			{#key fini}
				{#if revelation}
					<ProfilCol
						profil={data.profil.map((z) => z + revelation!.piedAltitude)}
						mode="revele"
						altitude={revelation.altitude}
						label={revelation.nom}
						remplir
					/>
				{:else}
					<ProfilCol profil={data.profil} mode="jeu" label="Profil du col mystère" remplir />
				{/if}
			{/key}
		</div>
		<ul class="legende" aria-label="Légende des pentes">
			{#each CARTE.rampe as c, i (i)}
				<li><span style:background={c}></span>{LEGENDE[i]}</li>
			{/each}
		</ul>
	</section>

	<aside class="panneau">
		{#if pret}
			{#if !fini}
				<section aria-label="Ton essai">
					<p class="compteur">
						Essai {essais.length + 1} sur {data.essaisMax}
						<span aria-hidden="true">
							{#each Array(data.essaisMax) as _, i (i)}<span class="pic" class:utilise={i < essais.length}>▲</span>{/each}
						</span>
					</p>
					<Recherche cols={data.cols} exclus={essais.map((e) => e.id)} desactive={envoi} onchoix={proposer} />
					<div class="secondaires">
						<button onclick={demanderIndice} disabled={envoi || bonus.length >= data.nbIndices}>
							{bonus.length >= data.nbIndices ? 'Plus d’indice' : `Un indice (${bonus.length + 1}/${data.nbIndices})`}
						</button>
						<button class="abandon" class:confirme={confirmeAbandon} onclick={abandonner} disabled={envoi}>
							{confirmeAbandon ? 'Sûr ? Voir la réponse' : 'Abandonner'}
						</button>
					</div>
					{#if erreur}<p class="erreur" role="alert">{erreur}</p>{/if}
				</section>
			{:else}
				<section class="fin" aria-live="polite">
					<h2>{titreFin}</h2>
					<p>
						{#if gagne}{revelation?.nom}, {revelation?.altitude} m.{:else}C'était {revelation?.nom} ({revelation?.altitude} m).{/if}
						<a href={revelation?.source} target="_blank" rel="noopener">Fiche Wikipédia</a>
					</p>
					<button class="partager" onclick={partager}>{copie ? 'Copié, à toi de le coller !' : 'Partager mon score'}</button>
					<p class="prochain">
						{#if data.aujourdhui}Prochain col dans <strong>{hms(resteMs)}</strong>{:else}Archive : ne compte pas dans tes stats.{/if}
						<button class="rejouer" onclick={rejouer}>Rejouer</button>
					</p>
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
									{#if e.ecartAltitude === 0}Même altitude{:else}{e.ecartAltitude > 0 ? '▲' : '▼'} Le bon col est {Math.abs(e.ecartAltitude)} m {e.ecartAltitude >
										0
											? 'plus haut'
											: 'plus bas'}{/if}{#if e.memeMassif}<span class="massif">Bon massif</span>{/if}
								</span>
							{/if}
						</li>
					{/each}
				</ol>
			{/if}
		{/if}
	</aside>

	<footer>Données : © contributeurs OpenStreetMap (ODbL), altimétrie © IGN, Wikipédia (CC BY-SA).</footer>
</div>

<div id="regles" popover>
	<h2>Comment jouer</h2>
	<p>Un col français par jour, tiré du Tour de France. Trois essais pour le trouver à partir de son profil.</p>
	<p>Après chaque essai : la distance jusqu'au bon col, la direction à suivre (la flèche pointe vers lui) et s'il est plus haut ou plus bas.</p>
	<p>Bloqué ? Demande un indice : la catégorie, puis le massif, puis l'altitude du sommet, puis la ville de départ. Ils sont gratuits mais comptés dans ton score (💡).</p>
	<p>Le profil est celui du versant le plus dur. Les altitudes sont comptées depuis le pied.</p>
	<button popovertarget="regles" popovertargetaction="hide">Compris</button>
</div>

<style>
	/* Mobile : une colonne qui défile. Ordinateur : tout tient dans l'écran (voir la requête média plus bas). */
	.ecran {
		display: grid;
		grid-template-areas: 'tete' 'planche' 'panneau' 'pied';
		gap: 14px;
		max-inline-size: 760px;
		margin-inline: auto;
		padding: 10px 16px 32px;
	}
	header {
		grid-area: tete;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
	}
	header img {
		block-size: clamp(76px, 18vw, 96px);
		inline-size: auto;
		mix-blend-mode: multiply; /* le fond blanc du logo se fond dans le papier */
	}
	.tete-droite {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0 16px;
	}
	.accueil {
		display: flex;
	}
	.lien {
		padding: 0;
		min-block-size: 44px;
		display: inline-flex;
		align-items: center;
		font-weight: 700;
		color: var(--encre);
		background: none;
		border: 0;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.cartouche.archive {
		background: var(--papier-fonce);
	}
	.cartouche {
		padding: 6px 12px;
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
		font-size: 1.2rem;
		line-height: 1.1;
	}
	.date {
		color: var(--discret);
		font-size: 0.85rem;
	}

	.planche {
		grid-area: planche;
		display: flex;
		flex-direction: column;
		background: var(--papier);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		overflow: hidden;
		box-shadow: 0 1px 0 var(--filet), 0 18px 40px -24px oklch(0.3 0.05 60 / 0.45);
	}
	.entete {
		padding: 16px 18px 2px;
	}
	h1 {
		margin: 0;
		font-size: clamp(1.8rem, 5vw, 2.4rem);
		font-weight: 800;
		font-style: italic;
		line-height: 1;
		letter-spacing: -0.01em;
	}
	.sous-titre {
		margin: 4px 0 0;
		color: var(--encre-douce);
		font-weight: 500;
	}
	.chiffres {
		display: grid;
		grid-template-columns: repeat(4, auto);
		justify-content: start;
		gap: 2px 24px;
		margin: 12px 0 0;
	}
	dt {
		font-size: 0.8rem;
		color: var(--discret);
	}
	dd {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 480px) {
		.chiffres {
			grid-template-columns: repeat(2, auto);
		}
	}
	.bonus {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 12px 0 0;
		padding: 0;
	}
	.bonus li {
		padding: 3px 10px;
		font-weight: 700;
		background: var(--jaune);
		border: 1.5px solid var(--encre);
		border-radius: 999px;
	}
	.bonus span {
		font-weight: 500;
	}
	.zone-profil {
		block-size: clamp(240px, 58vw, 420px);
	}
	.legende {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		margin: 0;
		padding: 4px 18px 12px;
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

	.panneau {
		grid-area: panneau;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.compteur {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin: 0 0 8px;
		font-weight: 700;
		font-size: 1.1rem;
	}
	.pic {
		margin-inline-start: 4px;
		color: var(--filet);
	}
	.pic.utilise {
		color: var(--encre);
	}
	.secondaires {
		display: flex;
		gap: 8px;
		margin-block-start: 10px;
	}
	.secondaires button {
		flex: 1;
		min-block-size: 44px;
		font-weight: 700;
		color: var(--encre);
		background: var(--carton);
		border: 1.5px solid var(--encre);
		border-radius: var(--rayon);
	}
	.secondaires button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	.abandon.confirme {
		color: var(--carton);
		background: var(--rouge);
		border-color: var(--rouge);
	}
	.erreur {
		margin: 10px 0 0;
		color: var(--rouge);
		font-weight: 600;
	}

	.essais {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.essais li {
		display: grid;
		grid-template-columns: auto 1fr auto auto;
		grid-template-areas: 'pastille nom dist boussole' 'pastille alt alt alt';
		align-items: center;
		gap: 0 12px;
		padding: 8px 12px;
		background: var(--carton);
		border: 1px solid var(--filet);
		border-radius: var(--rayon);
		animation: arrivee 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.essais li.trouve {
		grid-template-areas: 'pastille nom dist boussole';
		border: 2px solid var(--vert);
		background: oklch(0.95 0.05 145);
	}
	.pastille {
		grid-area: pastille;
		inline-size: 14px;
		block-size: 14px;
		border-radius: 50%;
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
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
		color: var(--encre-douce);
		font-size: 0.95rem;
	}
	.massif {
		padding: 0 8px;
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--encre);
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
		padding: 16px 18px;
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
	}
	.fin h2 {
		margin: 0;
		font-size: 1.7rem;
		font-weight: 800;
		font-style: italic;
		line-height: 1.1;
	}
	.fin > p {
		margin: 4px 0 0;
	}
	.fin a {
		color: var(--bleu);
		font-weight: 600;
	}
	.partager {
		inline-size: 100%;
		min-block-size: 52px;
		margin-block: 14px 4px;
		font-size: 1.2rem;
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
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin: 0;
		color: var(--encre-douce);
	}
	.rejouer {
		flex: none;
		min-block-size: 40px;
		padding: 0 14px;
		font-weight: 700;
		color: var(--encre);
		background: none;
		border: 1.5px solid var(--encre);
		border-radius: var(--rayon);
	}
	.prochain strong {
		font-variant-numeric: tabular-nums;
		color: var(--encre);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
		margin: 10px 0 0;
		padding-block-start: 10px;
		border-block-start: 1px solid var(--filet);
		text-align: center;
	}

	footer {
		grid-area: pied;
		font-size: 0.78rem;
		color: var(--discret);
	}

	#regles {
		max-inline-size: min(34rem, calc(100vw - 32px));
		padding: 20px 22px;
		color: var(--encre);
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		box-shadow: 6px 6px 0 var(--encre);
	}
	#regles::backdrop {
		background: oklch(0.3 0.04 60 / 0.25);
	}
	#regles h2 {
		margin: 0 0 8px;
		font-style: italic;
		font-weight: 800;
	}
	#regles p {
		margin: 0 0 8px;
	}
	#regles button {
		margin-block-start: 6px;
		min-block-size: 44px;
		padding: 0 18px;
		font-weight: 800;
		font-style: italic;
		color: var(--carton);
		background: var(--encre);
		border: 0;
		border-radius: var(--rayon);
	}

	/* Ordinateur : tout l'écran, sans défilement. Profil à gauche, jeu à droite. */
	@media (min-width: 960px) and (min-height: 600px) {
		.ecran {
			block-size: 100dvh;
			max-inline-size: 1360px;
			grid-template-columns: minmax(0, 1.6fr) minmax(340px, 1fr);
			grid-template-rows: auto minmax(0, 1fr) auto;
			grid-template-areas: 'tete tete' 'planche panneau' 'pied pied';
			gap: 12px 28px;
			padding: 10px 32px 10px;
		}
		header img {
			block-size: 72px;
		}
		.planche {
			min-block-size: 0;
		}
		.zone-profil {
			flex: 1;
			block-size: auto;
			min-block-size: 0;
		}
		.panneau {
			min-block-size: 0;
			padding-block-start: 4px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.essais li,
		.boussole svg {
			animation: none;
			transition: none;
		}
	}
</style>
