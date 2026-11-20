<!-- Champ de saisie avec suggestions (combobox ARIA) : flèches, Entrée, Échap, clic. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { suggestions } from './jeu.ts';

	type ColNom = { id: string; nom: string; massif: string };
	type Props = { cols: ColNom[]; exclus: string[]; desactive?: boolean; onchoix: (c: ColNom) => void };
	let { cols, exclus, desactive = false, onchoix }: Props = $props();

	const uid = $props.id();
	let saisie = $state('');
	let actif = $state(0);
	let ouvert = $state(false);

	const liste = $derived(suggestions(saisie, cols.filter((c) => !exclus.includes(c.id))));

	function choisir(c: ColNom) {
		onchoix(c);
		saisie = '';
		ouvert = false;
		actif = 0;
	}

	function touche(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			ouvert = true;
			const n = liste.length || 1;
			actif = (actif + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
			tick().then(() => document.getElementById(`${uid}-opt-${actif}`)?.scrollIntoView({ block: 'nearest' }));
		} else if (e.key === 'Escape') {
			ouvert = false;
		}
	}
</script>

<form
	class="recherche"
	onsubmit={(e) => {
		e.preventDefault();
		if (liste[actif]) choisir(liste[actif].col);
	}}
>
	<label for="{uid}-champ" class="sr-only">Nom du col</label>
	<div class="ligne">
		<input
			id="{uid}-champ"
			type="text"
			role="combobox"
			aria-autocomplete="list"
			aria-expanded={ouvert && liste.length > 0}
			aria-controls="{uid}-liste"
			aria-activedescendant={ouvert && liste.length ? `${uid}-opt-${actif}` : undefined}
			autocomplete="off"
			autocapitalize="off"
			spellcheck="false"
			enterkeyhint="go"
			placeholder="Galibier, Ventoux, Aubisque…"
			disabled={desactive}
			bind:value={saisie}
			oninput={() => {
				ouvert = true;
				actif = 0;
			}}
			onkeydown={touche}
			onfocus={() => (ouvert = true)}
			onblur={() => setTimeout(() => (ouvert = false), 150)}
		/>
		<button type="submit" disabled={desactive || !liste.length}>Valider</button>
	</div>
	{#if ouvert && liste.length}
		<ul id="{uid}-liste" role="listbox" aria-label="Suggestions">
			{#each liste as { col: c, parMassif }, i (c.id)}
				{#if parMassif && !liste[i - 1]?.parMassif}
					<li class="groupe" role="presentation">Tous les cols : {c.massif}</li>
				{/if}
				<li id="{uid}-opt-{i}" role="option" aria-selected={i === actif}>
					<button type="button" tabindex="-1" onclick={() => choisir(c)} onmouseenter={() => (actif = i)}>
						<span>{c.nom}</span>
						<small>{c.massif}</small>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</form>

<style>
	.recherche {
		position: relative;
	}
	.ligne {
		display: flex;
		gap: 8px;
	}
	input {
		flex: 1;
		min-inline-size: 0;
		min-block-size: 52px;
		padding: 0 16px;
		font: inherit;
		font-size: 1.15rem;
		font-weight: 600;
		color: var(--encre);
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
	}
	input::placeholder {
		color: var(--discret);
		font-weight: 500;
	}
	input:disabled {
		opacity: 0.5;
	}
	.ligne > button {
		min-block-size: 52px;
		padding: 0 20px;
		font-size: 1.1rem;
		font-weight: 800;
		font-style: italic;
		color: var(--carton);
		background: var(--encre);
		border: 0;
		border-radius: var(--rayon);
	}
	.ligne > button:disabled {
		opacity: 0.35;
		cursor: default;
	}
	ul {
		position: absolute;
		z-index: 2;
		inset-inline: 0;
		inset-block-start: calc(100% + 6px);
		margin: 0;
		padding: 6px;
		list-style: none;
		background: var(--carton);
		border: 2px solid var(--encre);
		border-radius: var(--rayon);
		box-shadow: 0 12px 28px oklch(0.3 0.04 60 / 0.18);
		max-block-size: min(50vh, 340px);
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.groupe {
		margin: 6px 12px 2px;
		padding-block-start: 8px;
		border-block-start: 1px solid var(--filet);
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--discret);
	}
	.groupe:first-child {
		margin-block-start: 0;
		padding-block-start: 2px;
		border: 0;
	}
	li button {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		inline-size: 100%;
		min-block-size: 44px;
		padding: 8px 12px;
		text-align: start;
		font-size: 1.1rem;
		font-weight: 600;
		color: var(--encre);
		background: none;
		border: 0;
		border-radius: 6px;
	}
	li[aria-selected='true'] button {
		background: var(--papier-fonce);
	}
	small {
		color: var(--discret);
		font-size: 0.85rem;
		font-weight: 500;
	}
</style>
