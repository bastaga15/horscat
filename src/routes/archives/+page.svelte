<script lang="ts">
	import { SITE } from '#lib/site.ts';
	import { onMount } from 'svelte';
	import { bilan, chargerPartie, chargerStats, partiesTerminees, remettreAZero, type Mode, type Partie } from '#lib/jeu.ts';

	let { data } = $props();

	type Etat = { libelle: string; classe: string };
	let etats = $state<Record<number, Etat>>({});
	let bilans = $state<{ nom: string; max: number; b: ReturnType<typeof bilan> }[]>([]);
	let serie = $state({ serie: 0, meilleureSerie: 0 });
	const NIVEAUX = ['', 'Facile', 'Moyen', 'Expert'];

	const fmtDate = (d: string) =>
		new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)).replace(/ 1 /, ' 1er ');

	/** État d'une carte pour un mode ; le gruppetto est signalé dans le libellé. */
	function etatDe(p: Partie, mode: Mode): Etat {
		const max = mode === 'facile' ? data.essaisFacile : data.essaisMax;
		const pref = mode === 'facile' ? 'Gruppetto : ' : '';
		const gagne = p.essais.some((e) => e.trouve);
		if (p.revelation)
			return gagne
				? { libelle: p.essais.length === 1 ? `${pref}victoire d’étape` : `${pref}trouvé ${p.essais.length}/${max}`, classe: 'gagne' }
				: { libelle: `${pref}${p.essais.length < max ? 'voiture-balai' : 'hors délais'}`, classe: 'perdu' };
		return p.essais.length ? { libelle: `${pref}en course`, classe: 'encours' } : { libelle: 'Au départ', classe: '' };
	}

	onMount(() => {
		remettreAZero();
		etats = Object.fromEntries(
			data.cartes.map(({ numero }) => {
				const classique = chargerPartie(numero, 'classique');
				const facile = chargerPartie(numero, 'facile');
				// le classique l'emporte ; sinon on montre le gruppetto s'il a été commencé
				const p = classique.essais.length || classique.revelation || !(facile.essais.length || facile.revelation) ? etatDe(classique, 'classique') : etatDe(facile, 'facile');
				return [numero, p];
			})
		);
		const parties = partiesTerminees();
		bilans = [
			{ nom: 'Classique', max: data.essaisMax, b: bilan(parties, 'classique', data.essaisMax) },
			{ nom: 'Gruppetto', max: data.essaisFacile, b: bilan(parties, 'facile', data.essaisFacile) }
		].filter((x) => x.b.jouees > 0);
		const s = chargerStats(data.essaisMax);
		serie = { serie: s.serie, meilleureSerie: s.meilleureSerie };
	});
</script>

<svelte:head>
	<title>Étapes précédentes · HorsCat, le jeu des cols de vélo</title>
	<meta name="description" content="Toutes les étapes passées de HorsCat : rejoue les profils de cols du Tour de France que tu as ratés, autant de fois que tu veux." />
	<link rel="canonical" href="{SITE}/archives" />
</svelte:head>

<main>
	<header>
		<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour à l’étape du jour" width="520" height="440" /></a>
		<a class="lien" href="/">Étape du jour</a>
	</header>
	<h1>Les étapes précédentes</h1>
	<p class="chapeau">Tu as raté une étape ? Elles se recourent toutes, autant de fois que tu veux. Elles ne comptent pas dans ta série en jaune.</p>

	{#if bilans.length}
		<section class="bilan" aria-labelledby="h-bilan">
			<h2 id="h-bilan">Ton bilan sur cet appareil</h2>
			<div class="modes-bilan">
				{#each bilans as { nom, max, b } (nom)}
					<dl>
						<dt>{nom}</dt>
						<dd class="gros">{b.trouvees} <small>trouvé{b.trouvees > 1 ? 's' : ''} sur {b.jouees}</small></dd>
						<dd class="detail">
							Trouvés {#each b.parEssais as n, i (i)}{i ? ' · ' : ''}{i ? `en ${i + 1} essais` : 'du 1er coup'} : {n}{/each}
						</dd>
					</dl>
				{/each}
			</div>
			<p class="detail">Série en jaune : {serie.serie} jour{serie.serie > 1 ? 's' : ''} · record {serie.meilleureSerie} (étape du jour en classique). Tes parties restent sur cet appareil.</p>
		</section>
	{/if}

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
	.bilan {
		margin: 0 0 18px;
		padding: 12px 16px;
		background: var(--carton);
		border: 1.5px solid var(--filet);
		border-radius: var(--rayon);
	}
	.bilan h2 {
		margin: 0 0 8px;
		font-size: 1.1rem;
		font-weight: 800;
		font-style: italic;
	}
	.modes-bilan {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 32px;
	}
	.bilan dl {
		margin: 0;
	}
	.bilan dt {
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--discret);
	}
	.bilan dd {
		margin: 0;
	}
	.gros {
		font-size: 1.6rem;
		font-weight: 800;
		font-style: italic;
	}
	.gros small {
		font-size: 0.9rem;
		font-weight: 600;
		font-style: normal;
		color: var(--encre-douce);
	}
	.detail {
		margin: 4px 0 0;
		font-size: 0.85rem;
		color: var(--discret);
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
