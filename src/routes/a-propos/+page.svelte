<script lang="ts">
	import { SITE } from '#lib/site.ts';
</script>

<svelte:head>
	<title>HorsCat, le jeu quotidien des cols de vélo : comment ça marche</title>
	<meta
		name="description"
		content="HorsCat est un jeu gratuit et sans compte : chaque jour, devine un col français du Tour de France à partir de son profil altimétrique, en trois essais."
	/>
	<link rel="canonical" href="{SITE}/a-propos" />
</svelte:head>

<main>
	<header>
		<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour à l’étape du jour" width="520" height="440" /></a>
		<a class="lien" href="/">Jouer l’étape du jour</a>
	</header>
	<h1>Devine un col de vélo chaque jour</h1>
	<p class="chapeau">
		HorsCat est un jeu quotidien gratuit pour les amoureux du vélo : tu as le profil d’un col du Tour de France, et trois essais pour trouver
		son nom. Un nouveau col sort chaque jour à minuit.
	</p>

	<section>
		<h2>Comment jouer</h2>
		<ul>
			<li>
				<strong>Un profil, rien d’autre.</strong> Tu vois la distance, le dénivelé, la pente moyenne et la pente de chaque kilomètre. À toi de
				reconnaître le col.
			</li>
			<li>
				<strong>Trois essais.</strong> Après chaque essai, tu sais à combien de kilomètres est le bon col, dans quelle direction, et s’il monte
				plus haut ou moins haut.
			</li>
			<li>
				<strong>Des indices au choix.</strong> La difficulté, le massif, l’altitude ou la ville de départ : chaque indice te coûte des points.
			</li>
			<li>
				<strong>Le gruppetto.</strong> Un mode plus facile : le massif est donné et tu choisis parmi quatre noms.
			</li>
		</ul>
		<p>Une fois le col trouvé, tu découvres sa photo, son « rétro-pédalage » (son histoire, souvent liée au Tour de France) et sa « Radio-Tour » (une anecdote).</p>
	</section>

	<section>
		<h2>Quels cols ?</h2>
		<p>
			Des cols français déjà empruntés par le Tour de France, des Pyrénées aux Alpes en passant par le Massif central et les Vosges. Les
			niveaux vont du col facile à l’ascension d’expert, pour que chacun puisse trouver, que tu roules le dimanche ou tous les jours.
		</p>
	</section>

	<section>
		<h2>Sans compte, sans pub</h2>
		<p>
			Pas d’inscription, pas de cookie, pas de publicité : tes parties et ta série de jours en jaune restent dans ton navigateur. Tu as raté
			une étape ? Les <a href="/archives">étapes précédentes</a> se rejouent à volonté.
		</p>
	</section>

	<p class="appel"><a class="jouer" href="/">Jouer l’étape du jour</a></p>
</main>

<footer>
	<span>© 2026, HorsCat</span>
	<a href="/mentions-legales">Mentions légales et crédits</a>
</footer>

<style>
	main {
		max-inline-size: 70ch;
		margin-inline: auto;
		padding: 10px 16px 24px;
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
		margin: 12px 0 8px;
		font-size: clamp(2rem, 5vw, 2.6rem);
		font-weight: 800;
		font-style: italic;
		line-height: 1;
	}
	h2 {
		margin: 22px 0 4px;
		font-size: 1.15rem;
		font-weight: 800;
		font-style: italic;
	}
	.chapeau {
		font-size: 1.1rem;
	}
	p,
	li {
		margin: 0 0 6px;
		line-height: 1.5;
	}
	ul {
		margin: 0 0 6px;
		padding-inline-start: 1.2em;
	}
	a {
		color: oklch(0.45 0.14 250); /* le bleu glacier, foncé pour rester lisible en texte courant */
		text-underline-offset: 2px;
	}
	.appel {
		margin-block-start: 24px;
	}
	.jouer {
		display: inline-flex;
		align-items: center;
		min-block-size: 48px;
		padding: 0 22px;
		font-size: 1.15rem;
		font-weight: 800;
		font-style: italic;
		text-decoration: none;
		color: var(--encre);
		background: var(--jaune);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		box-shadow: 3px 3px 0 var(--encre);
	}
	footer {
		display: flex;
		justify-content: space-between;
		max-inline-size: 70ch;
		margin-inline: auto;
		padding: 0 16px 20px;
		font-size: 0.85rem;
		color: var(--discret);
	}
	footer a {
		color: inherit;
	}
</style>
