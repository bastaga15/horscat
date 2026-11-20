<script lang="ts">
	import Jeu from '#lib/Jeu.svelte';
	let { data } = $props();
</script>

<!-- key : passer d'une archive à l'autre remonte le composant (la partie se recharge depuis le stockage local) -->
{#key data.numero}
	<Jeu {data} />
{/key}
