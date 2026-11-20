<!-- Page d'erreur : une étape pas encore courue (404) ou une crevaison côté serveur. -->
<script lang="ts">
	import { page } from '$app/state';
	const perdu = $derived(page.status === 404);
</script>

<svelte:head><title>{perdu ? 'Hors parcours' : 'Crevaison'} · HorsCat</title></svelte:head>

<main>
	<a href="/" class="accueil"><img src="/logo.webp" alt="HorsCat, retour à l’étape du jour" width="520" height="440" /></a>
	<h1>{perdu ? 'Hors parcours' : 'Crevaison'}</h1>
	<p>
		{perdu
			? 'Cette page n’est pas sur le tracé : l’étape n’existe pas, ou elle n’est pas encore courue.'
			: 'Le serveur a crevé. Le temps de changer la chambre à air, réessaie dans un instant.'}
	</p>
	<p class="actions">
		<a class="bouton" href="/">Étape du jour</a>
		<a href="/archives">Étapes précédentes</a>
	</p>
</main>

<style>
	main {
		display: grid;
		justify-items: center;
		gap: 10px;
		max-inline-size: 34rem;
		margin: 0 auto;
		padding: 48px 16px;
		text-align: center;
	}
	img {
		block-size: 110px;
		inline-size: auto;
		mix-blend-mode: multiply;
	}
	h1 {
		margin: 8px 0 0;
		font-size: clamp(2.2rem, 7vw, 3rem);
		font-weight: 800;
		font-style: italic;
		line-height: 1;
	}
	p {
		margin: 0;
		line-height: 1.5;
		color: var(--encre-douce);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 12px 20px;
		margin-block-start: 10px;
	}
	.actions a {
		font-weight: 700;
		color: var(--encre);
		text-underline-offset: 3px;
	}
	.actions .bouton {
		padding: 10px 20px;
		font-style: italic;
		font-weight: 800;
		text-decoration: none;
		background: var(--jaune);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		box-shadow: 3px 3px 0 var(--encre);
	}
</style>
