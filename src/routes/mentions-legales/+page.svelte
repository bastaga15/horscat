<script lang="ts">
	import { SITE } from '#lib/site.ts';
</script>

<svelte:head>
	<title>Mentions légales · HorsCat</title>
	<meta name="description" content="Éditeur, hébergement, données personnelles et crédits de HorsCat, le jeu quotidien des cols de vélo." />
	<link rel="canonical" href="{SITE}/mentions-legales" />
</svelte:head>

<main>
	<header>
		<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour à l’étape du jour" width="520" height="440" /></a>
		<a class="lien" href="/">Étape du jour</a>
	</header>
	<h1>Mentions légales</h1>

	<section>
		<h2>Éditeur</h2>
		<p>HorsCat est un projet personnel et non commercial.</p>
		<p>Contact : <a href="mailto:contact@horscat.fr">contact@horscat.fr</a></p>
	</section>

	<section>
		<h2>Hébergement</h2>
		<p>Le site est hébergé par :</p>
		<p>Vercel Inc.<br />440 N Barranca Ave #4133<br />Covina, CA 91723, États-Unis<br /><a href="https://vercel.com">vercel.com</a></p>
	</section>

	<section>
		<h2>Données personnelles</h2>
		<p>
			HorsCat ne demande aucun compte et ne collecte aucune donnée personnelle. Tes parties et tes stats restent dans ton navigateur
			(stockage local). Pas de publicité, pas de cookie.
		</p>
		<p>
			Pour améliorer le jeu, ton navigateur envoie des statistiques anonymes quand tu ouvres une page (laquelle, ton pays, mobile ou ordinateur, le site ou le lien court d’où tu viens), puis quand tu commences une étape, la finis ou la partages :
			le numéro de l’étape, le mode, trouvé ou non, le nombre d’essais, les indices pris, la durée de la partie et la longueur de ta
			série. Rien qui permette de te reconnaître : ni identifiant, ni cookie, et ton adresse IP n’est pas enregistrée (ton navigateur sert seulement à écarter les robots, il n’est pas conservé). Ces chiffres ne
			servent qu’à compter, par exemple combien de joueurs trouvent le col du jour.
		</p>
		<p>Comme tout hébergeur, Vercel peut garder des journaux techniques (dont l’adresse IP) pour la sécurité du service.</p>
		<p>Une question : <a href="mailto:contact@horscat.fr">contact@horscat.fr</a></p>
	</section>

	<section>
		<h2>Propriété intellectuelle</h2>
		<p>
			Sauf mention contraire, les contenus de HorsCat (nom, logo, design, code) sont protégés par le droit de la propriété
			intellectuelle. Toute reproduction, représentation, adaptation ou réutilisation, totale ou partielle, sans autorisation
			préalable, est interdite.
		</p>
	</section>

	<section>
		<h2>Crédits</h2>
		<p>Ces données libres font exister le jeu, merci à leurs contributeurs :</p>
		<ul>
			<li>Tracés : © les contributeurs <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> (ODbL), calculés avec <a href="https://brouter.de">BRouter</a>.</li>
			<li>Altitudes : RGE ALTI © <a href="https://geoservices.ign.fr">IGN</a> (Licence Ouverte Etalab 2.0).</li>
			<li>
				Liste des cols, rétro-pédalages et Radio-Tour : rédigés à partir de <a href="https://fr.wikipedia.org">Wikipédia</a>
				(<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr">CC BY-SA 4.0</a>), réutilisables sous la même licence.
			</li>
			<li>Photos : <a href="https://commons.wikimedia.org">Wikimedia Commons</a>, auteur et licence indiqués sur chaque photo.</li>
		</ul>
	</section>
</main>

<footer>© 2026, HorsCat</footer>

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
	p,
	li {
		margin: 0 0 6px;
		line-height: 1.5;
	}
	ul {
		margin: 0;
		padding-inline-start: 1.2em;
	}
	a {
		color: oklch(0.45 0.14 250); /* le bleu glacier, foncé pour rester lisible en texte courant */
		text-underline-offset: 2px;
	}
	footer {
		padding: 0 16px 20px;
		text-align: center;
		font-size: 0.85rem;
		color: var(--discret);
	}
</style>
