<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { envoyerEvenement, sourceDuLien } from '#lib/jeu.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const PAGES: Record<string, string> = { '/': 'jeu', '/archives/[numero]': 'jeu', '/archives': 'etapes', '/mentions-legales': 'mentions' };
	let premiere = true;
	let derniere = ''; // dernière visite envoyée : effacer ?o= de l'adresse relance l'effet, sans nouvelle page

	// Visite anonyme (lib/server/stats.ts) : page, appareil et site d'origine ; ni identifiant, ni cookie.
	$effect(() => {
		const nom = PAGES[page.route.id ?? ''];
		if (!nom) return;
		const numero = Number(page.params.numero) || undefined;
		if (derniere === `${nom}:${numero}`) return;
		derniere = `${nom}:${numero}`;
		// document.referrer ne décrit que l'arrivée sur le site : pas les pages visitées ensuite
		const referent = premiere && document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : undefined;
		// lien court (horscat.fr/reddit) : la source prime sur le référent, puis on la retire de l'adresse affichée
		const source = premiere ? sourceDuLien(location.search) : undefined;
		if (source) {
			const u = new URL(location.href);
			u.searchParams.delete('o');
			goto(u.pathname + u.search + u.hash, { state: page.state, shallow: true, replace: true });
		}
		const origine = source ?? referent;
		premiere = false;
		envoyerEvenement({
			type: 'visite',
			page: nom,
			numero,
			origine: origine && origine !== location.hostname ? origine : undefined,
			appareil: matchMedia('(pointer: coarse)').matches ? 'mobile' : 'ordinateur'
		});
	});
</script>

<svelte:head>
	<link rel="icon" href="/favicon.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<meta name="theme-color" content="oklch(0.955 0.024 88)" />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500;1,600;1,700;1,800&family=Caveat:wght@600;700&display=swap"
	/>
</svelte:head>

{@render children()}
