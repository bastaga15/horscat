<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<!-- shortcut: les polices des 4 thèmes candidats ; ne garder que celles du thème retenu -->
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Big+Shoulders+Display:wght@700;800&family=Bowlby+One&family=Figtree:wght@500;600;700;800&family=Saira+Condensed:wght@500;700&display=swap"
	/>
</svelte:head>

{@render children()}
