<!-- Une partie complète (col du jour ou archive), en mode classique ou facile. Données : donneesJeu() côté serveur. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import CarteCol from '#lib/CarteCol.svelte';
	import ProfilCol from '#lib/ProfilCol.svelte';
	import Recherche from '#lib/Recherche.svelte';
	import { CARTE, LEGENDE } from '#lib/theme.ts';
	import { SITE } from '#lib/site.ts';
	import {
		carre,
		bilan,
		chargerPartie,
		chargerStats,
		enregistrerFin,
		envoyerEvenement,
		partiesTerminees,
		points,
		remettreAZero,
		sauverPartie,
		suiteDuClassique,
		textePartage,
		type Bonus,
		type IndiceClient,
		type Mode,
		type Revelation,
		type Stats
	} from '#lib/jeu.ts';

	type Donnees = {
		numero: number;
		date: string;
		aujourdhui: boolean;
		niveau: number;
		essaisMax: number;
		essaisFacile: number;
		indices: { cle: string; libelle: string }[];
		msAvantMinuit: number;
		profil: number[];
		stats: { km: number; dPlus: number; penteMoy: number; penteMax: number | null };
		cols: { id: string; nom: string; massif: string }[];
	};
	let { data }: { data: Donnees } = $props();

	let mode = $state<Mode>('classique');
	let essais = $state<IndiceClient[]>([]);
	let bonus = $state<Bonus[]>([]);
	let revelation = $state<Revelation | null>(null);
	let facile = $state<{ massif: string; choix: { id: string; nom: string }[] } | null>(null);
	let stats = $state<Stats | null>(null);
	// bilan de toutes les parties finies sur cet appareil : classique (archives comprises) et gruppetto ; la série, elle, ne suit que l'étape du jour
	let bilans = $state<{ nom: string; b: ReturnType<typeof bilan> }[]>([]);
	const totalJouees = $derived(bilans.reduce((n, x) => n + x.b.jouees, 0));
	const totalTrouvees = $derived(bilans.reduce((n, x) => n + x.b.trouvees, 0));
	function majBilans() {
		const parties = partiesTerminees();
		bilans = [
			{ nom: 'Classique', b: bilan(parties, 'classique', data.essaisMax) },
			{ nom: 'Gruppetto', b: bilan(parties, 'facile', data.essaisFacile) }
		];
	}
	let pret = $state(false);
	let envoi = $state(false);
	let erreur = $state('');
	let copie = $state(false);
	let confirmeAbandon = $state(false);
	let confirmeFacile = $state(false);
	// les 4 propositions du facile trahissent la réponse : une fois vues, le classique de cette carte est fermé
	let classiqueFerme = $state(false);
	const cleFerme = () => `horscat:classique-ferme:${data.numero}`;
	let resteMs = $state(0);

	const max = $derived(mode === 'facile' ? data.essaisFacile : data.essaisMax);
	const gagne = $derived(essais.some((e) => e.trouve));
	const fini = $derived(revelation !== null);
	const abandon = $derived(fini && !gagne && essais.length < max);
	const pts = $derived(points(mode, essais, bonus));
	const accueil = $derived(page.url.pathname === '/');
	const NIVEAUX = ['', 'Facile', 'Moyen', 'Expert'];
	const fmt = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
	const dateCarte = $derived(
		new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${data.date}T12:00:00Z`)).replace(/^1 /, '1er ')
	);

	function charger(m: Mode) {
		if (m === 'classique' && classiqueFerme) return;
		if (m === 'facile' && !classiqueFerme && !chargerPartie(data.numero, 'classique').revelation) {
			classiqueFerme = true;
			try {
				localStorage.setItem(cleFerme(), '1');
			} catch {
				/* stockage bloqué */
			}
		}
		confirmeFacile = false;
		mode = m;
		const p = chargerPartie(data.numero, m);
		essais = p.essais;
		bonus = p.bonus;
		revelation = p.revelation;
		erreur = '';
		confirmeAbandon = false;
		if (m === 'facile' && !facile) appel('facile', {}).then((res) => res && (facile = res));
		if (p.revelation) rafraichirRevelation(m);
	}

	/** Partie déjà finie : la révélation gardée dans le navigateur date de la fin de partie. On la redemande pour avoir
	 * les textes, la photo et le lien du moment. /api/abandon ne fait que la renvoyer, sans rien enregistrer. */
	async function rafraichirRevelation(m: Mode) {
		try {
			const r = await fetch('/api/abandon', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ numero: data.numero }) });
			const res = r.ok ? await r.json() : null;
			if (res?.revelation && mode === m && revelation) {
				revelation = res.revelation;
				sauver();
			}
		} catch {
			/* hors ligne : on garde la révélation enregistrée */
		}
	}

	onMount(() => {
		remettreAZero();
		let m: Mode = 'classique';
		try {
			classiqueFerme = localStorage.getItem(cleFerme()) === '1';
			// une carte jamais vue s'ouvre toujours en classique ; le gruppetto ne revient que s'il a déjà fermé le classique de cette carte
			if (classiqueFerme) m = 'facile';
		} catch {
			/* stockage bloqué */
		}
		charger(m);
		stats = chargerStats(data.essaisMax);
		majBilans();
		pret = true;

		const fin = Date.now() + data.msAvantMinuit;
		const tic = () => (resteMs = Math.max(0, fin - Date.now()));
		tic();
		const t = setInterval(tic, 1000);
		return () => clearInterval(t);
	});

	/** Passer en facile ferme le classique de la carte s'il n'est pas fini : on demande confirmation. */
	function versFacile() {
		if (mode === 'facile') return;
		if (classiqueFerme || confirmeFacile || chargerPartie(data.numero, 'classique').revelation) return charger('facile');
		confirmeFacile = true;
		setTimeout(() => (confirmeFacile = false), 4000);
	}

	const sauver = () => {
		sauverPartie({ numero: data.numero, mode, essais, bonus, revelation });
		majBilans();
	};

	/** Appel à l'API du jeu ; renvoie null et affiche une erreur lisible en cas d'échec. */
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
			if (!r.ok) throw new Error(res?.message ?? 'Crevaison : le serveur ne répond pas, réessaie.');
			return res;
		} catch (e) {
			erreur = e instanceof Error && e.message !== 'Failed to fetch' ? e.message : 'Crevaison, pas de réseau. Réessaie.';
			return null;
		} finally {
			envoi = false;
		}
	}

	const signaler = (type: 'debut' | 'fin' | 'partage', infos: object = {}) => envoyerEvenement({ type, numero: data.numero, mode, ...infos });
	// début de la partie en cours, pour sa durée ; 0 si elle a repris après un rechargement (durée inconnue)
	let debutPartie = 0;
	function commencer() {
		if (essais.length || bonus.length) return;
		debutPartie = Date.now();
		if (!suiteDuClassique(mode, chargerPartie(data.numero, 'classique'))) signaler('debut');
	}

	function terminer(r: Revelation, trouve: boolean) {
		revelation = r;
		// seul le col du jour compte (classique ou gruppetto, la première partie terminée l'emporte) ; les archives affichent les stats sans les modifier
		const compte = data.aujourdhui;
		const rejouee = compte && chargerStats(data.essaisMax).dernierCompte === data.numero;
		stats = compte ? enregistrerFin(data.essaisMax, data.numero, trouve, essais.length) : chargerStats(data.essaisMax);
		signaler('fin', {
			trouve,
			essais: essais.length,
			indices: bonus.map((b) => b.cle),
			duree_s: debutPartie ? (Date.now() - debutPartie) / 1000 : null,
			serie: compte ? stats.serie : null,
			rejouee
		});
	}


	async function proposer(c: { id: string }) {
		commencer();
		const res = await appel('essai', { id: c.id, rang: essais.length + 1, mode });
		if (!res) return;
		essais = [...essais, res.indice];
		if (res.revelation) terminer(res.revelation, res.indice.trouve);
		sauver();
	}

	async function prendreIndice(cle: string) {
		if (bonus.some((b) => b.cle === cle)) return;
		commencer();
		const res = await appel('indice', { cle });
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
		commencer();
		const res = await appel('abandon', {});
		if (!res) return;
		terminer(res.revelation, false);
		sauver();
	}

	async function partager() {
		const texte = textePartage({ numero: data.numero, mode, essais, essaisMax: max, bonus, url: page.url.origin });
		signaler('partage', { trouve: gagne, essais: essais.length });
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
		gagne
			? essais.length === 1
				? 'Victoire d’étape !'
				: `Trouvé en ${essais.length} essais`
			: abandon
				? 'Dans la voiture-balai'
				: 'Hors délais'
	);
</script>

<svelte:head>
	{#if accueil}
		<!-- l'accueil change de col chaque jour : titre et description stables, avec les mots que les gens tapent dans Google -->
		<title>HorsCat : devine un col de vélo chaque jour, jeu gratuit</title>
		<meta
			name="description"
			content="Chaque jour, un nouveau col du Tour de France à deviner à partir de son profil. Jeu quotidien gratuit, sans compte : trois essais pour trouver le col."
		/>
		<link rel="canonical" href="{SITE}/" />
	{:else}
		<!-- archives : presque identiques entre elles (même texte, profil sans réponse), on ne les propose pas à Google -->
		<title>HorsCat étape {data.numero}{data.aujourdhui ? '' : ` du ${dateCarte}`} · le jeu des cols</title>
		<meta name="description" content="Un profil de col du Tour de France, trois essais pour le trouver. Étape {data.numero} de HorsCat." />
		<meta name="robots" content="noindex,follow" />
	{/if}
	<!-- aperçu des liens partagés (WhatsApp, iMessage, X…) : le profil de l'étape, sans la réponse -->
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="HorsCat" />
	<meta property="og:title" content="HorsCat · Étape {data.numero} : quel est ce col ?" />
	<meta property="og:description" content="Un profil, trois essais. Trouve le col du jour." />
	<meta property="og:url" content="{page.url.origin}{page.url.pathname}" />
	<meta property="og:image" content="{page.url.origin}/og/{data.numero}.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Profil de l'étape {data.numero} de HorsCat, coloré selon la pente" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<div class="ecran" class:fini>
	<header>
		<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour à l’étape du jour" width="520" height="440" /></a>
		<nav class="tete-droite" aria-label="Navigation">
			{#if !data.aujourdhui}<a class="lien sauf-mobile" href="/">Étape du jour</a>{/if}
			<a class="lien" href="/archives">Étapes<span class="long">&nbsp;précédentes</span></a>
			<button class="lien" popovertarget="regles">Règle<span class="long">ment</span><span class="court">s</span></button>
			<button class="lien" popovertarget="mes-stats"><span class="mes">Mes stats</span><span class="mes-court">Stats</span></button>
			<div class="cartouche" class:archive={!data.aujourdhui}>
				<p class="numero">Étape {data.numero}</p>
				<p class="date">{#if data.aujourdhui}{dateCarte}{:else}<span class="long">Étape du </span>{dateCarte}{/if}</p>
				<p class="niveau" aria-label="Difficulté : {NIVEAUX[data.niveau]}">
					<span aria-hidden="true">{'▲'.repeat(data.niveau)}<span class="vide">{'▲'.repeat(3 - data.niveau)}</span></span>
					{NIVEAUX[data.niveau]}
				</p>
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
				<div><dt>Pente<span class="long">&nbsp;moyenne</span><span class="court">&nbsp;moy.</span></dt><dd>{fmt(data.stats.penteMoy)} %</dd></div>
				<div><dt><span class="long">Max sur 1 km</span><span class="court">Max 1 km</span></dt><dd>{fmt(data.stats.penteMax ?? 0)} %</dd></div>
			</dl>
			{#if mode === 'facile' && facile && !revelation}
				<!-- mode facile : le massif est donné d'entrée -->
				<ul class="bonus" aria-label="Indice donné"><li><span>Massif</span> {facile.massif}</li></ul>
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
					<div class="barre">
						<div class="modes" role="group" aria-label="Mode de jeu">
							<button aria-pressed={mode === 'classique'} onclick={() => charger('classique')} disabled={classiqueFerme}>Classique</button>
							<button aria-pressed={mode === 'facile'} onclick={versFacile} class:confirme={confirmeFacile}>
								{confirmeFacile ? 'Sûr ? Sans retour' : 'Gruppetto'}
							</button>
						</div>
						{#if confirmeFacile}
							<p class="avertissement" role="status">Le gruppetto montre 4 propositions : tu ne pourras plus courir cette étape en classique.</p>
						{:else if classiqueFerme}
							<p class="avertissement">Tu as vu les propositions : cette étape se court dans le gruppetto.</p>
						{/if}
						<p class="compteur">
							<span>Essai {essais.length + 1} sur {max}</span>
							<span aria-hidden="true">
								{#each Array(max) as _, i (i)}<span class="pic" class:utilise={i < essais.length}>▲</span>{/each}
							</span>
						</p>
					</div>

					{#if mode === 'classique'}
						<Recherche cols={data.cols} exclus={essais.map((e) => e.id)} desactive={envoi} onchoix={proposer} />
						<section class="indices" aria-labelledby="titre-indices">
							<p class="indices-titre"><span id="titre-indices">Un coup d'oreillette ?</span> <small>Chacun fait baisser ton score.</small></p>
							<div class="grille-indices">
								{#each data.indices as i (i.cle)}
									{@const b = bonus.find((x) => x.cle === i.cle)}
									{#if b}
										<p class="indice revele"><span>{i.libelle}</span><strong>{b.valeur}</strong></p>
									{:else}
										<button class="indice" onclick={() => prendreIndice(i.cle)} disabled={envoi}>
											<span>{i.libelle}</span><strong aria-hidden="true">?</strong>
											<span class="sr-only">: révéler</span>
										</button>
									{/if}
								{/each}
							</div>
						</section>
					{:else if facile}
						<div class="qcm" role="group" aria-label="Quatre propositions">
							{#each facile.choix as c (c.id)}
								{@const tente = essais.some((e) => e.id === c.id)}
								<button onclick={() => proposer(c)} disabled={envoi || tente} class:rate={tente}>{c.nom}</button>
							{/each}
						</div>
					{:else}
						<p class="chargement">Préparation des propositions…</p>
					{/if}

					<div class="pied-jeu">
						{#if erreur}<p class="erreur" role="alert">{erreur}</p>{/if}
						<button class="abandon" class:confirme={confirmeAbandon} onclick={abandonner} disabled={envoi}>
							{confirmeAbandon ? 'Sûr ? Voir la réponse' : 'Monter dans la voiture-balai'}
						</button>
					</div>
				</section>

				{#if essais.length}
					<ol class="essais" aria-label="Tes essais">
						{#each essais as e, i (e.id)}
							<li>
								<span class="pastille" style:background={couleur(e)} aria-hidden="true"></span>
								<span class="nom"><span class="rang">{i + 1}.</span> {e.nom}</span>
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
							</li>
						{/each}
					</ol>
				{/if}
			{:else if revelation}
				<section class="fin" aria-live="polite">
					<div class="resume">
						<div class="titre-fin">
							<h2>{titreFin}</h2>
							<p class="score"><strong>{pts}</strong> pts</p>
						</div>
						<p class="ligne-essais">
							{#each essais as e (e.id)}<span class="pastille" style:background={couleur(e)} title={e.nom}></span>{/each}
							{#if bonus.length}<span>💡 {bonus.length} indice{bonus.length > 1 ? 's' : ''}</span>{/if}
							{#if mode === 'facile'}<span class="etiquette">Gruppetto</span>{/if}
							<a href={revelation.source} target="_blank" rel="noopener">Fiche Wikipédia</a>
						</p>
						<div class="actions">
							<button class="partager" onclick={partager}>{copie ? 'Copié, colle-le à tes potes !' : 'Partager mon score'}</button>
							<a class="rejouer" href="/archives">Rejouer</a>
						</div>
						<p class="prochain">
							<span>{#if data.aujourdhui}Prochaine étape dans <strong>{hms(resteMs)}</strong>{:else}Étape passée : ne compte pas dans ta série.{/if}</span>
							{#if stats && totalJouees}
								<span class="stats-ligne">
									<span><strong>{totalJouees}</strong> partie{totalJouees > 1 ? 's' : ''}</span>
									<span><strong>{Math.round((totalTrouvees / totalJouees) * 100)} %</strong> de trouvés</span>
									<span><strong>{stats.serie}</strong> jour{stats.serie > 1 ? 's' : ''} en jaune</span>
									<span>record <strong>{stats.meilleureSerie}</strong></span>
								</span>
							{/if}
						</p>
					</div>
					<CarteCol col={revelation} remplir />
				</section>
			{/if}
		{/if}
	</aside>

	<footer>
		<span>© 2026, HorsCat</span>
		<span class="liens-pied"><a href="/a-propos">À propos</a><a href="/mentions-legales">Mentions légales et crédits</a></span>
	</footer>
</div>

<div id="mes-stats" popover class="bulle">
	<h2>Mes stats</h2>
	{#if totalJouees}
		<dl class="mes-stats">
			{#each bilans as { nom, b } (nom)}
				<div><dt>{nom}</dt><dd>{b.trouvees} <small>trouvé{b.trouvees > 1 ? 's' : ''} sur {b.jouees}</small></dd></div>
			{/each}
			<div><dt>Jours en jaune</dt><dd>{stats?.serie ?? 0}</dd></div>
			<div><dt>Record</dt><dd>{stats?.meilleureSerie ?? 0}</dd></div>
		</dl>
	{:else}
		<p>Rien pour l'instant : tes stats apparaissent dès ta première étape terminée.</p>
	{/if}
	<p class="contact">Les archives et le gruppetto comptent dans tes parties. Seule l'étape du jour fait avancer ta série, classique ou gruppetto : sinon, on la gonflerait en rejouant les archives. Tout reste sur ton appareil.</p>
	<button popovertarget="mes-stats" popovertargetaction="hide">Compris, on roule</button>
</div>

<div id="regles" popover class="bulle">
	<h2>Le règlement de course</h2>
	<p class="ds">Le briefing du directeur sportif, avant le départ.</p>
	<ol>
		<li><strong>Une étape par jour.</strong> Un col français passé par le Tour. Tu n'as que son profil : trouve son nom en trois essais.</li>
		<li><strong>Lis la course.</strong> Après chaque essai, tu sais à combien de kilomètres est le bon col, dans quelle direction (suis la flèche) et s'il monte plus haut ou moins haut.</li>
		<li><strong>L'oreillette.</strong> Coincé ? La voiture peut te souffler la difficulté, le massif, l'altitude ou la ville de départ. Chaque info te coûte des points.</li>
		<li><strong>Le gruppetto.</strong> Le massif est donné, quatre noms au choix, deux essais. Il compte dans ta série, mais pas de retour en classique sur l'étape.</li>
		<li><strong>La voiture-balai.</strong> Tu peux monter dedans à tout moment : la réponse s'affiche, l'étape compte comme perdue.</li>
	</ol>
	<p class="contact">Un bug, une idée, un col à ajouter ? <a href="mailto:contact@horscat.fr">contact@horscat.fr</a></p>
	<button popovertarget="regles" popovertargetaction="hide">Compris, on roule</button>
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
	.accueil {
		display: flex;
	}
	.tete-droite {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0 16px;
	}
	/* sur téléphone, « Étapes » suffit : les trois liens tiennent sur une ligne */
	@media (max-width: 480px) {
		.tete-droite {
			gap: 0 12px;
		}
		.long {
			display: none;
		}
	}
	/* « Mes stats » en entier dès 371 px (iPhone SE 2 et 3 : 375 px) ; en dessous, « Stats » pour que le cartouche d'étape tienne sur une ligne */
	.mes-court {
		display: none;
	}
	@media (max-width: 370px) {
		.mes {
			display: none;
		}
		.mes-court {
			display: inline;
		}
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
	.cartouche {
		padding: 6px 12px;
		border: 2px solid var(--encre);
		border-radius: 4px;
		background: var(--carton);
		text-align: end;
		box-shadow: 3px 3px 0 var(--encre);
	}
	.cartouche.archive {
		background: var(--papier-fonce);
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
	.date,
	.niveau {
		color: var(--discret);
		font-size: 0.85rem;
		line-height: 1.25;
	}
	.niveau {
		font-weight: 700;
		color: var(--encre-douce);
	}
	.niveau .vide {
		color: var(--filet);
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
	.modes {
		display: flex;
		padding: 3px;
		background: var(--papier-fonce);
		border: 1.5px solid var(--encre);
		border-radius: 999px;
	}
	.modes button {
		min-block-size: 36px;
		padding: 0 16px;
		font-weight: 700;
		color: var(--encre-douce);
		background: none;
		border: 0;
		border-radius: 999px;
	}
	.modes button[aria-pressed='true'] {
		color: var(--carton);
		background: var(--encre);
	}
	.modes button.confirme {
		color: var(--carton);
		background: var(--rouge);
	}
	.modes button:disabled {
		opacity: 0.45;
		text-decoration: line-through;
	}
	.avertissement {
		margin: -4px 0 0;
		font-size: 0.85rem;
		color: var(--discret);
	}
	.compteur {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
		margin: 0 0 8px;
		font-weight: 700;
		font-size: 1.05rem;
	}
	.pic {
		margin-inline-start: 4px;
		color: var(--filet);
	}
	.pic.utilise {
		color: var(--encre);
	}
	.indices {
		margin-block-start: 14px;
	}
	.indices-titre {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin: 0 0 6px;
		font-weight: 700;
	}
	.indices-titre small {
		font-weight: 500;
		color: var(--discret);
	}
	.grille-indices {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 6px;
	}
	/* une case par indice : « ? » tant qu'il n'est pas demandé, la réponse à la place ensuite */
	.indice {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px;
		min-block-size: 44px;
		margin: 0;
		padding: 8px 12px;
		font: inherit;
		text-align: start;
		color: var(--encre);
		background: var(--carton);
		border: 1.5px dashed var(--encre-douce);
		border-radius: var(--rayon);
	}
	.indice span {
		color: var(--encre-douce);
		font-weight: 600;
	}
	.indice strong {
		font-weight: 800;
	}
	button.indice:hover:not(:disabled) {
		border-style: solid;
		background: var(--papier-fonce);
	}
	.indice.revele {
		border: 1.5px solid var(--encre);
		background: var(--jaune);
	}
	.indice.revele span {
		color: var(--encre);
		font-weight: 500;
	}
	.qcm {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.qcm button {
		min-block-size: 56px;
		padding: 6px 10px;
		font-size: 1.1rem;
		font-weight: 700;
		color: var(--encre);
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		box-shadow: 2px 2px 0 var(--encre);
	}
	.qcm button.rate {
		color: var(--discret);
		text-decoration: line-through;
		box-shadow: none;
		border-color: var(--filet);
	}
	.chargement {
		color: var(--discret);
	}
	.pied-jeu {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-block-start: 10px;
	}
	.abandon {
		margin-inline-start: auto;
		min-block-size: 40px;
		padding: 0 14px;
		font-weight: 700;
		color: var(--encre-douce);
		background: none;
		border: 1.5px solid var(--filet);
		border-radius: var(--rayon);
	}
	.abandon.confirme {
		color: var(--carton);
		background: var(--rouge);
		border-color: var(--rouge);
	}
	.erreur {
		margin: 0;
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
	.pastille {
		grid-area: pastille;
		display: inline-block;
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
	@keyframes arrivee {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}

	.fin {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.resume {
		padding: 12px 16px;
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
	}
	.titre-fin {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}
	.titre-fin h2 {
		margin: 0;
		font-size: 1.6rem;
		font-weight: 800;
		font-style: italic;
		line-height: 1.1;
	}
	.score {
		margin: 0;
		white-space: nowrap;
		font-weight: 700;
	}
	.score strong {
		font-size: 1.8rem;
		font-weight: 800;
		font-style: italic;
		font-variant-numeric: tabular-nums;
	}
	.ligne-essais {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 10px;
		margin: 4px 0 0;
		font-size: 0.9rem;
		color: var(--encre-douce);
	}
	.ligne-essais a {
		margin-inline-start: auto;
		color: var(--bleu);
		font-weight: 600;
	}
	.etiquette {
		padding: 0 8px;
		font-weight: 700;
		background: var(--papier-fonce);
		border-radius: 999px;
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-block: 10px 6px;
	}
	.partager {
		flex: 1;
		min-block-size: 48px;
		font-size: 1.15rem;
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
	.rejouer {
		display: inline-flex;
		align-items: center;
		min-block-size: 48px;
		padding: 0 16px;
		font-weight: 700;
		color: var(--encre);
		text-decoration: none;
		background: none;
		border: 1.5px solid var(--encre);
		border-radius: var(--rayon);
	}
	.prochain {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 2px 12px;
		margin: 0;
		font-size: 0.9rem;
		color: var(--encre-douce);
	}
	.prochain strong {
		font-variant-numeric: tabular-nums;
		color: var(--encre);
	}
	.stats-ligne {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px 14px;
		color: var(--encre-douce);
	}
	.stats-ligne span {
		white-space: nowrap;
	}

	footer {
		grid-area: pied;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between; /* le lien s'aligne sur le bord droit de la colonne de jeu */
		gap: 4px 16px;
		font-size: 0.78rem;
		color: var(--discret);
	}
	footer a {
		color: inherit;
		text-underline-offset: 2px;
	}
	.liens-pied {
		display: flex;
		gap: 4px 14px;
	}

	.bulle {
		max-inline-size: min(34rem, calc(100vw - 32px));
		padding: 20px 22px;
		color: var(--encre);
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		box-shadow: 6px 6px 0 var(--encre);
	}
	.bulle::backdrop {
		background: oklch(0.3 0.04 60 / 0.25);
	}
	.bulle h2 {
		margin: 0 0 8px;
		font-style: italic;
		font-weight: 800;
	}
	.bulle p {
		margin: 0 0 8px;
	}
	#regles .ds {
		font-family: 'Caveat', cursive;
		font-size: 1.3rem;
		line-height: 1.1;
		color: var(--encre-douce);
	}
	.bulle .contact {
		margin-block-start: 4px;
		font-size: 0.9rem;
		color: var(--encre-douce);
	}
	.bulle .contact a {
		color: var(--bleu);
		font-weight: 600;
	}
	#regles ol {
		display: grid;
		gap: 8px;
		margin: 0 0 8px;
		padding-inline-start: 1.4em;
		line-height: 1.4;
	}
	#regles li::marker {
		font-weight: 800;
		font-style: italic;
	}
	.mes-stats {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
		margin: 0 0 8px;
	}
	.mes-stats dt {
		font-size: 0.85rem;
		color: var(--encre-douce);
	}
	.mes-stats dd {
		margin: 0;
		font-size: 1.6rem;
		font-weight: 800;
		font-style: italic;
	}
	.mes-stats dd small {
		font-size: 0.85rem;
		font-weight: 600;
		font-style: normal;
		color: var(--encre-douce);
	}
	.bulle button {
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
			grid-template-columns: minmax(0, 1.6fr) minmax(360px, 1fr);
			grid-template-rows: auto minmax(0, 1fr) auto;
			grid-template-areas: 'tete tete' 'planche panneau' 'pied pied';
			gap: 12px 28px;
			padding: 10px 32px 10px;
		}
		/* À la révélation : le résumé (score, partage) passe sous le profil, la photo et les textes du col ont toute la droite.
		 * .panneau et .fin s'effacent (display: contents) : le résumé et la carte du col deviennent des cases de la grille.
		 * Hauteur minimale plutôt que fixe : si les textes ne tiennent vraiment pas (petite fenêtre, très long texte), la page défile au lieu de les couper. */
		.ecran.fini {
			block-size: auto;
			min-block-size: 100dvh;
			grid-template-columns: minmax(0, 1fr) minmax(440px, 1fr);
			grid-template-rows: auto minmax(0, 1fr) auto auto;
			grid-template-areas: 'tete tete' 'planche carte' 'resume carte' 'pied pied';
		}
		.ecran.fini .panneau,
		.ecran.fini .fin {
			display: contents;
		}
		.resume {
			grid-area: resume;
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
		}
		/* la carte postale prend la hauteur restante : sa photo s'étire ou se tasse */
		.fin {
			flex: 1;
			min-block-size: 0;
		}
	}

	/* écran bas : le résumé se tasse pour laisser la place aux textes de la révélation */
	@media (min-width: 960px) and (min-height: 600px) and (max-height: 700px) {
		/* le résumé est sous le profil : l'en-tête du col se tasse pour laisser de la hauteur au profil */
		.ecran.fini {
			row-gap: 8px;
		}
		.ecran.fini header img {
			block-size: 60px;
		}
		.ecran.fini h1 {
			font-size: 1.7rem;
		}
		.ecran.fini .sous-titre {
			margin-block: 2px 0;
		}
		.ecran.fini .chiffres {
			margin-block-start: 6px;
		}
		.ecran.fini dd {
			font-size: 1.1rem;
		}
		.ecran.fini .legende {
			padding-block: 4px 6px;
		}
		.ecran.fini .stats-ligne {
			display: none; /* série et record restent sur la page des étapes précédentes */
		}
		.ecran.fini .titre-fin h2 {
			font-size: 1.35rem;
		}
		.fin {
			gap: 10px;
		}
		.resume {
			padding: 8px 14px;
		}
		.actions {
			margin-block: 6px 4px;
		}
		.partager,
		.rejouer {
			min-block-size: 40px;
		}
	}

	.court {
		display: none;
	}
	.barre {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-block-end: 8px;
	}
	.barre .compteur {
		margin: 0;
	}

	/* Téléphone, partie en cours : tout tient dans l'écran ; le profil prend la hauteur qui reste (au moins 150 px pour rester lisible, sinon la page défile).
	 * L'écran de fin (photo, histoire) défile comme avant. Vérifié à 375×667, 375×812, 360×640 et 390×844. */
	@media (max-width: 480px) {
		.court {
			display: inline;
		}
		.sauf-mobile {
			display: none; /* le logo ramène déjà à l'étape du jour */
		}
		.ecran:not(.fini) {
			min-block-size: 100dvh;
			box-sizing: border-box;
			grid-template-rows: auto minmax(min-content, 1fr) auto auto;
			gap: 8px;
			padding: 6px 16px 8px;
		}
		.ecran:not(.fini) header img {
			block-size: 56px;
		}
		.ecran:not(.fini) .tete-droite {
			flex-wrap: nowrap;
			gap: 0 10px;
		}
		.ecran:not(.fini) .lien {
			min-block-size: 40px;
			font-size: 0.95rem;
		}
		.ecran:not(.fini) .cartouche {
			padding: 3px 8px;
			box-shadow: 2px 2px 0 var(--encre);
		}
		.ecran:not(.fini) .numero {
			font-size: 1.05rem;
		}
		.ecran:not(.fini) .date,
		.ecran:not(.fini) .niveau {
			font-size: 0.75rem;
			line-height: 1.2;
		}
		.ecran:not(.fini) .planche {
			min-block-size: min-content; /* « overflow: hidden » ramènerait le minimum automatique à 0 et rognerait la légende */
		}
		.ecran:not(.fini) .entete {
			padding: 10px 14px 0;
		}
		.ecran:not(.fini) h1 {
			font-size: 1.5rem;
		}
		.ecran:not(.fini) .chiffres {
			grid-template-columns: repeat(4, auto);
			justify-content: space-between;
			gap: 0 8px;
			margin-block-start: 6px;
		}
		.ecran:not(.fini) dt {
			font-size: 0.7rem;
		}
		.ecran:not(.fini) dd {
			font-size: 1.05rem;
		}
		.ecran:not(.fini) .zone-profil {
			flex: 1 1 150px;
			block-size: auto;
			min-block-size: 150px;
		}
		.ecran:not(.fini) .legende {
			gap: 2px 8px;
			padding: 2px 14px 8px;
			font-size: 0.7rem;
		}
		.ecran:not(.fini) .legende span {
			inline-size: 12px;
			block-size: 8px;
		}
		.ecran:not(.fini) .panneau {
			gap: 8px;
		}
		.barre {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 4px 8px;
			margin-block-end: 6px;
		}
		.barre .avertissement {
			order: 3;
			flex-basis: 100%;
			margin: 0;
		}
		.barre .compteur {
			font-size: 0.95rem;
		}
		.indices {
			margin-block-start: 8px;
		}
		.indices-titre {
			margin-block-end: 4px;
			font-size: 0.9rem;
		}
		.indice {
			min-block-size: 40px;
			padding: 4px 12px;
		}
		.pied-jeu {
			margin-block-start: 6px;
		}
		.abandon {
			min-block-size: 40px;
		}
		.essais {
			gap: 6px;
		}
		.essais li {
			padding: 5px 10px;
		}
		.nom,
		.dist {
			font-size: 1rem;
		}
		.alt {
			font-size: 0.85rem;
		}
		footer {
			font-size: 0.72rem;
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
