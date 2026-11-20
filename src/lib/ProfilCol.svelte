<!--
	Profil altimétrique d'un col, coloré par tronçon selon la pente.
	mode « jeu » : axe des altitudes relatif au pied (+0, +500 m…) et sommet masqué, pour ne rien trahir.
	mode « revele » : altitudes absolues et altitude du sommet.
-->
<script lang="ts">
	import { PAS_M, classePente, graduations, kmTotal, troncons } from './profil.ts';
	import { THEMES, type NomTheme } from './themes.ts';

	type Props = { profil: number[]; theme?: NomTheme; mode?: 'jeu' | 'revele'; altitude?: number | null; label?: string };
	let { profil, theme = 'epure', mode = 'jeu', altitude = null, label = 'Profil du col' }: Props = $props();

	const uid = $props.id();
	let largeur = $state(0);

	const T = $derived(THEMES[theme]);
	const W = $derived(largeur);
	const H = $derived(Math.round(Math.min(Math.max(W * 0.56, 240), 440)));
	const marge = { g: 46, d: 16, h: 52, b: 30 };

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
	const silhouette = $derived(`${marge.g},${sol} ${ligne} ${x(km).toFixed(1)},${sol}`);

	// tronçons assez larges pour porter leur % : 500 m (montées courtes), 1 km, ou 2 km sur petit écran
	const pxParKm = $derived((W - marge.g - marge.d) / km);
	const longueur = $derived(km <= 6 && pxParKm * 0.5 >= 24 ? 0.5 : pxParKm >= 24 ? 1 : 2);

	const morceaux = $derived(
		troncons(profil, longueur).map((t) => {
			const p = pts.slice(t.i0, t.i1 + 1);
			const largeurPx = x(t.fin) - x(t.debut);
			return {
				...t,
				classe: classePente(t.pente),
				poly: `${p[0][0].toFixed(1)},${sol} ${p.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ')} ${p[p.length - 1][0].toFixed(1)},${sol}`,
				// face supérieure (route en relief) pour le thème épuré
				dessus: [...p, ...[...p].reverse().map(([a, b]) => [a + 9, b - 9] as const)]
					.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`)
					.join(' '),
				cx: (x(t.debut) + x(t.fin)) / 2,
				haut: Math.min(...p.map(([, b]) => b)),
				largeurPx
			};
		})
	);

	const fmt = (v: number, d = 1) =>
		Math.abs(v) < 0.5 ? '0' : v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
	const dPlus = $derived(profil.reduce((s, z, i) => s + Math.max(0, z - (profil[i - 1] ?? z)), 0));

	// graduations d'altitude : relatives au pied en mode jeu (sinon l'axe trahirait l'altitude réelle)
	const gradZ = $derived(
		mode === 'jeu'
			? graduations(bas - z0, haut - z0, 4).filter((v) => v >= 0).map((v) => ({ z: z0 + v, txt: v === 0 ? '0' : `+${v}` }))
			: graduations(bas, haut, 4).map((v) => ({ z: v, txt: `${v}` }))
	);
	const gradFines = $derived(theme === 'carte' ? graduations(bas, haut, 18) : []);
	const gradKm = $derived(graduations(0, km, Math.max(3, Math.floor(W / 70))));
	const fmtKm = (k: number) => k.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

	const sommet = $derived(pts[pts.length - 1]);
	const texteSommet = $derived(mode === 'jeu' ? '? m' : `${Math.round(altitude ?? zMax)} m`);
	const aria = $derived(
		`${label} : ${fmt(km)} km, ${Math.round(dPlus)} m de dénivelé positif, pente moyenne ${fmt(((profil[profil.length - 1] - z0) / (km * 1000)) * 100)} %`
	);
</script>

<div class="profil theme-{theme}" bind:clientWidth={largeur} style:--fond={T.fond} style:--encre={T.encre}>
	{#if largeur}
		<svg viewBox="0 0 {W} {H}" width={W} height={H} role="img" aria-label={aria} style:font-family={T.police}>
			<defs>
				<clipPath id="{uid}-reveal"><rect class="balayage" x="0" y="0" width={W} height={H} /></clipPath>
				{#if theme === 'affiche'}
					<pattern id="{uid}-trame" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
						<circle cx="2.5" cy="2.5" r="1" fill={T.encre} opacity="0.16" />
					</pattern>
				{/if}
				{#if theme === 'carte' || theme === 'affiche'}
					<filter id="{uid}-papier" x="0" y="0" width="100%" height="100%">
						<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
						<feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 0.09 0" />
					</filter>
				{/if}
				{#if theme === 'tele'}
					<linearGradient id="{uid}-ciel" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stop-color="oklch(0.25 0.045 255)" />
						<stop offset="1" stop-color="oklch(0.16 0.025 260)" />
					</linearGradient>
					{#each T.rampe as c, i (i)}
						<linearGradient id="{uid}-g{i}" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0" stop-color={c} />
							<stop offset="1" stop-color={c} stop-opacity="0.12" />
						</linearGradient>
					{/each}
					<filter id="{uid}-halo" x="-5%" y="-20%" width="110%" height="140%">
						<feGaussianBlur stdDeviation="3" result="flou" />
						<feMerge><feMergeNode in="flou" /><feMergeNode in="SourceGraphic" /></feMerge>
					</filter>
				{/if}
			</defs>

			<!-- fond -->
			<rect width={W} height={H} fill={theme === 'tele' ? `url(#${uid}-ciel)` : T.fond} />
			{#if theme === 'carte' || theme === 'affiche'}
				<rect width={W} height={H} filter="url(#{uid}-papier)" />
			{/if}
			{#if theme === 'affiche'}
				<circle cx={W * 0.68} cy={marge.h + (H - marge.h) * 0.26} r={Math.min(H * 0.28, W * 0.22)} fill="oklch(0.86 0.14 78)" />
			{/if}

			<!-- grille : courbes de niveau (carte) ou lignes simples -->
			{#each gradFines as z (z)}
				<line x1={marge.g} x2={W - marge.d} y1={y(z)} y2={y(z)} stroke={T.discret} stroke-width="0.5" opacity="0.35" />
			{/each}
			{#each gradZ as g (g.z)}
				<line
					x1={marge.g}
					x2={W - marge.d}
					y1={y(g.z)}
					y2={y(g.z)}
					stroke={T.discret}
					stroke-width={theme === 'carte' ? 1.1 : 0.7}
					opacity={theme === 'tele' ? 0.3 : 0.55}
					stroke-dasharray={theme === 'epure' ? '2 4' : undefined}
				/>
				<text
					x={marge.g - 8}
					y={y(g.z) + 4}
					text-anchor="end"
					font-size="12"
					fill={T.discret}
					font-style={theme === 'carte' ? 'italic' : undefined}>{g.txt}</text
				>
			{/each}

			<!-- profil -->
			<g clip-path="url(#{uid}-reveal)">
				{#if theme === 'affiche'}
					<polygon points={silhouette} fill={T.encre} transform="translate(5 4)" />
				{/if}
				{#if theme === 'epure'}
					{#each morceaux as m (m.i0)}
						<polygon points={m.dessus} style:fill="color-mix(in oklch, {T.rampe[m.classe]} 45%, {T.fond})" stroke={T.fond} stroke-width="1" />
					{/each}
				{/if}
				{#each morceaux as m (m.i0)}
					<polygon
						points={m.poly}
						fill={theme === 'tele' ? `url(#${uid}-g${m.classe})` : T.rampe[m.classe]}
						stroke={theme === 'epure' || theme === 'carte' ? T.fond : 'none'}
						stroke-width={theme === 'epure' ? 1.5 : 0.8}
					/>
				{/each}
				{#if theme === 'affiche'}
					<polygon points={silhouette} fill="url(#{uid}-trame)" />
				{/if}
				<polyline
					points={ligne}
					fill="none"
					stroke={T.trait}
					stroke-width={T.epaisseurTrait}
					stroke-linejoin="round"
					stroke-linecap="round"
					filter={theme === 'tele' ? `url(#${uid}-halo)` : undefined}
				/>
				{#if theme === 'affiche'}
					<line x1={marge.g} x2={x(km)} y1={sol} y2={sol} stroke={T.encre} stroke-width="2.6" />
				{/if}

				<!-- étiquettes de pente -->
				{#each morceaux as m (m.i0)}
					{@const p = fmt(m.pente)}
					{#if theme === 'tele'}
						<!-- au-dessus de la ligne, dans la couleur du tronçon ; pastille pour les passages durs -->
						{#if m.classe >= 4 && m.largeurPx >= 30}
							<g transform="translate({m.cx} {m.haut - 16})">
								<rect x="-16" y="-9" width="32" height="17" rx="3" fill={T.rampe[m.classe]} />
								<text y="4" text-anchor="middle" font-size="12" font-weight="700" fill={T.texteSur[m.classe]}>{p}</text>
							</g>
						{:else if m.largeurPx >= 22}
							<text x={m.cx} y={m.haut - 10} text-anchor="middle" font-size="11" font-weight="700" fill={T.rampe[m.classe]}>{p}</text>
						{/if}
					{:else if m.largeurPx >= 24}
						<text
							x={m.cx}
							y={sol - 9}
							text-anchor="middle"
							font-size={theme === 'affiche' ? 11 : 12}
							font-weight="700"
							font-family={T.policeChiffres}
							fill={T.texteSur[m.classe]}>{p}</text
						>
					{:else if m.largeurPx >= 13}
						<text
							transform="translate({m.cx + 4} {sol - 7}) rotate(-90)"
							font-size="11"
							font-weight="700"
							font-family={T.policeChiffres}
							fill={T.texteSur[m.classe]}>{p}</text
						>
					{/if}
				{/each}
			</g>

			<!-- axe des km -->
			{#each gradKm as k (k)}
				<text x={x(k)} y={H - 10} text-anchor="middle" font-size="12" fill={T.discret}>{fmtKm(k)}</text>
			{/each}

			<!-- sommet -->
			<g class="sommet" transform="translate({sommet[0]} {sommet[1]})">
				{#if theme === 'carte'}
					<path d="M0,-12 L6,-2 L-6,-2 Z" fill={T.encre} />
					<text x="-10" y="-6" text-anchor="end" font-size="15" font-style="italic" font-weight="600" fill={T.encre}>{texteSommet}</text>
				{:else if theme === 'affiche'}
					<text x="-6" y="-14" text-anchor="end" font-size="20" font-family={T.policeChiffres} fill={T.encre}>{texteSommet}</text>
				{:else if theme === 'tele'}
					<line y1="0" y2={-26} stroke={T.encre} stroke-width="1.5" />
					<g transform="translate(-4 -40)">
						<rect x={-86} y="-12" width="86" height="22" rx="3" fill={T.encre} />
						<text x="-43" y="4" text-anchor="middle" font-size="13" font-weight="700" fill={T.fond}>SOMMET {texteSommet}</text>
					</g>
				{:else}
					<circle r="4" fill={T.fond} stroke={T.encre} stroke-width="2" />
					<text x="-10" y="-12" text-anchor="end" font-size="15" font-weight="800" fill={T.encre}>{texteSommet}</text>
				{/if}
			</g>
		</svg>
	{/if}
</div>

<style>
	.profil {
		inline-size: 100%;
		line-height: 0;
	}
	svg {
		display: block;
		max-inline-size: 100%;
		block-size: auto;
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
