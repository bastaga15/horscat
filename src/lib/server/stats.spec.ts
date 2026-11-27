import { describe, expect, it } from 'vitest';
import { estRobot, lireEvenement } from './stats.ts';

describe('statistiques anonymes', () => {
	const fin = { type: 'fin', numero: 4, mode: 'classique', trouve: true, essais: 2, indices: ['massif', 'massif', 'pirate'], duree_s: 93.4, serie: 3, rejouee: false };

	it('garde un événement valide, nettoie les indices, arrondit la durée', () => {
		expect(lireEvenement(fin, 6)).toMatchObject({ ...fin, du_jour: false, indices: ['massif'], duree_s: 93, page: null, pays: null });
		expect(lireEvenement({ ...fin, numero: 6 }, 6)?.du_jour).toBe(true); // décidé par le serveur, pas par le navigateur
	});

	it('refuse le reste : type, mode, étape à venir, corps vide', () => {
		expect(lireEvenement({ ...fin, type: 'hack' }, 6)).toBeNull();
		expect(lireEvenement({ ...fin, mode: 'dieu' }, 6)).toBeNull();
		expect(lireEvenement({ ...fin, numero: 7 }, 6)).toBeNull();
		expect(lireEvenement(null, 6)).toBeNull();
	});

	it('garde le partage tel que le bouton « Partager mon score » l’envoie', () => {
		const partage = { type: 'partage', numero: 6, mode: 'classique', trouve: false, essais: 0 };
		expect(lireEvenement(partage, 6)).toMatchObject({ ...partage, du_jour: true, indices: null, duree_s: null });
	});

	it('borne les nombres aberrants au lieu de les croire', () => {
		const e = lireEvenement({ ...fin, essais: 99, serie: -1, duree_s: 1e9 }, 6)!;
		expect([e.essais, e.serie, e.duree_s]).toEqual([null, null, 86_400]);
	});

	it('visite : page, origine et appareil validés, pays pris au serveur, rien de plus', () => {
		const v = { type: 'visite', page: 'jeu', numero: 5, origine: 'l.instagram.com', appareil: 'mobile', mode: 'dieu', trouve: true };
		expect(lireEvenement(v, 6, 'FR')).toMatchObject({ type: 'visite', page: 'jeu', numero: 5, du_jour: false, origine: 'l.instagram.com', appareil: 'mobile', pays: 'FR', mode: null, trouve: true });
		expect(lireEvenement({ ...v, origine: 'https://x.fr/?mail=a@b.c', appareil: 'frigo' }, 6, 'france')).toMatchObject({ origine: null, appareil: null, pays: null });
		expect(lireEvenement({ type: 'visite', page: 'labo' }, 6)).toBeNull();
	});

	it('écarte les robots, pas les navigateurs de joueurs', () => {
		const joueur = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
		expect([estRobot(joueur), estRobot('Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/120.0'), estRobot('Googlebot/2.1'), estRobot(null)]).toEqual([false, true, true, true]);
	});
});
