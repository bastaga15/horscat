<!--
	Profil altimétrique d'un col, façon carte topo, coloré par tronçon selon la pente.
	mode « jeu » : axe des altitudes relatif au pied (0, +500 m…) et sommet masqué, pour ne rien trahir.
	              `profil` peut alors être relatif (pied à 0) : c'est ce que reçoit le client.
	mode « revele » : altitudes absolues et altitude du sommet.
-->
<script lang="ts">
	import { PAS_M, classePente, graduations, kmTotal, troncons } from './profil.ts';
	import { CARTE as T } from './theme.ts';

	/** remplir : le profil prend la hauteur de son conteneur (mise en page sur un seul écran) au lieu d'un ratio. */
	type Props = { profil: number[]; mode?: 'jeu' | 'revele'; altitude?: number | null; label?: string; remplir?: boolean };
	let { profil, mode = 'jeu', altitude = null, label = 'Profil du col', remplir = false }: Props = $props();

	const uid = $props.id();
	let largeur = $state(0);
	let hauteur = $state(0);

	const W = $derived(largeur);
	const H = $derived(remplir ? Math.max(hauteur, 150) : Math.round(Math.min(Math.max(W * 0.56, 240), 440)));
	const marge = { g: 46, d: 16, h: 40, b: 30 };

	const km = $derived(kmTotal(profil));
	const zMin = $derived(Math.min(...profil));
	const zMax = $derived(Math.max(...profil));
	const z0 = $derived(profil[0]);
	const etendue = $derived(Math.max(zMax - zMin, 80));
	// marge basse généreuse : les étiquettes de % se posent au pied des tronçons
	const bas = $derived(zMin - etendue * 0.2);
	const haut = $derived(zMax + etendue * 0.04);

	const x = (k: number) => marge.g + (k / km) * (W - marge.g - marge.d);
	const y = (z: number) => marge.h + ((haut - z) / (haut - bas)) * (H - marge.h - marge.b);
	const sol = $derived(H - marge.b);

	const pts = $derived(profil.map((z, i) => [x((i * PAS_M) / 1000), y(z)] as const));
	const ligne = $derived(pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' '));

	// tronçons assez larges pour porter leur % : 500 m (montées courtes), 1 km, ou 2 km sur petit écran
	const pxParKm = $derived((W - marge.g - marge.d) / km);
	const longueur = $derived(km <= 6 && pxParKm * 0.5 >= 24 ? 0.5 : pxParKm >= 24 ? 1 : 2);

	const morceaux = $derived(
		troncons(profil, longueur).map((t) => {
			const p = pts.slice(t.i0, t.i1 + 1);
			return {
				...t,
				classe: classePente(t.pente),
				poly: `${p[0][0].toFixed(1)},${sol} ${p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ')} ${p[p.length - 1][0].toFixed(1)},${sol}`,
				cx: (x(t.debut) + x(t.fin)) / 2,
				largeurPx: x(t.fin) - x(t.debut)
			};
		})
	);

	const fmt = (v: number, d = 1) =>
		Math.abs(v) < 0.5 ? '0' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
	const fmtKm = (k: number) => k.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
	const dPlus = $derived(profil.reduce((s, z, i) => s + Math.max(0, z - (profil[i - 1] ?? z)), 0));

	// graduations d'altitude : relatives au pied en mode jeu (sinon l'axe trahirait l'altitude réelle)
	const gradZ = $derived(
		mode === 'jeu'
			? graduations(bas - z0, haut - z0, 4).filter((v) => v >= 0).map((v) => ({ z: z0 + v, txt: v === 0 ? '0' : `+${v}` }))
			: graduations(bas, haut, 4).map((v) => ({ z: v, txt: `${v}` }))
	);
	const courbes = $derived(graduations(bas, haut, 18));
	const gradKm = $derived(graduations(0, km, Math.max(3, Math.floor(W / 70))));

	const sommet = $derived(pts[pts.length - 1]);
	const texteSommet = $derived(mode === 'jeu' ? '? m' : `${Math.round(altitude ?? zMax)} m`);
	const aria = $derived(
		`${label} : ${fmt(km)} km, ${Math.round(dPlus)} m de dénivelé positif, pente moyenne ${fmt(((profil[profil.length - 1] - z0) / (km * 1000)) * 100)} %`
	);
</script>

<div class="profil" class:remplir bind:clientWidth={largeur} bind:clientHeight={hauteur}>
	{#if largeur && (!remplir || hauteur)}
		<svg viewBox="0 0 {W} {H}" width={W} height={H} role="img" aria-label={aria}>
			<defs>
				<clipPath id="{uid}-reveal"><rect class="balayage" x="0" y="0" width={W} height={H} /></clipPath>
				<filter id="{uid}-papier" x="0" y="0" width="100%" height="100%">
					<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
					<feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 0.09 0" />
				</filter>
			</defs>

			<rect width={W} height={H} fill={T.papier} />
			<rect width={W} height={H} filter="url(#{uid}-papier)" />

			<!-- courbes de niveau : fines tous les ~50-100 m, maîtresses aux graduations -->
			{#each courbes as z (z)}
				<line x1={marge.g} x2={W - marge.d} y1={y(z)} y2={y(z)} stroke={T.courbe} stroke-width="0.5" opacity="0.35" />
			{/each}
			{#each gradZ as g (g.z)}
				<line x1={marge.g} x2={W - marge.d} y1={y(g.z)} y2={y(g.z)} stroke={T.courbe} stroke-width="1.1" opacity="0.55" />
				<text x={marge.g - 8} y={y(g.z) + 4} text-anchor="end" font-size="12" font-style="italic" fill={T.discret}>{g.txt}</text>
			{/each}

			<g clip-path="url(#{uid}-reveal)">
				{#each morceaux as m (m.i0)}
					<polygon points={m.poly} fill={T.rampe[m.classe]} stroke={T.papier} stroke-width="0.8" />
				{/each}
				<polyline points={ligne} fill="none" stroke={T.trait} stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" />

				<!-- étiquettes de pente -->
				{#each morceaux as m (m.i0)}
					{@const p = fmt(m.pente)}
					{#if m.largeurPx >= 24}
						<text x={m.cx} y={sol - 9} text-anchor="middle" font-size="12" font-weight="700" fill={T.texteSur[m.classe]}>{p}</text>
					{:else if m.largeurPx >= 13}
						<text transform="translate({m.cx + 4} {sol - 7}) rotate(-90)" font-size="11" font-weight="700" fill={T.texteSur[m.classe]}
							>{p}</text
						>
					{/if}
				{/each}
			</g>

			{#each gradKm as k (k)}
				<text x={x(k)} y={H - 10} text-anchor="middle" font-size="12" fill={T.discret}>{fmtKm(k)}</text>
			{/each}

			<g class="sommet">
				<path d="M0,-12 L6,-2 L-6,-2 Z" fill={T.encre} transform="translate({sommet[0]} {sommet[1]})" />
				<!-- au-dessus du point le plus haut du profil (pas seulement du sommet), avec un halo papier : jamais coupée par la ligne -->
				<text
					x={sommet[0] - 10}
					y={Math.min(sommet[1], y(zMax)) - 9}
					text-anchor="end"
					font-size="15"
					font-style="italic"
					font-weight="600"
					fill={T.encre}
					stroke={T.papier}
					stroke-width="4"
					stroke-linejoin="round"
					paint-order="stroke">{texteSommet}</text
				>
			</g>
		</svg>
	{/if}
</div>

<style>
	.profil {
		inline-size: 100%;
		line-height: 0;
	}
	/* le conteneur fixe la taille, le SVG s'y loge sans la modifier (sinon boucle de mesure) */
	.profil.remplir {
		position: relative;
		block-size: 100%;
		min-block-size: 150px;
	}
	.profil.remplir svg {
		position: absolute;
		inset: 0;
	}
	svg {
		display: block;
		max-inline-size: 100%;
		block-size: auto;
		font-family: 'Barlow Semi Condensed', sans-serif;
		font-variant-numeric: tabular-nums;
	}
	.balayage {
		transform-origin: 0 0;
		animation: balayage 1.6s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.sommet {
		animation: apparition 0.6s 1.1s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	@keyframes balayage {
		from {
			transform: scaleX(0);
		}
	}
	@keyframes apparition {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.balayage,
		.sommet {
			animation: none;
		}
	}
</style>
