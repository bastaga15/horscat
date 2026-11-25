# HorsCat : règles du projet

Jeu quotidien : deviner un col français à partir de son profil. Vue d'ensemble dans `README.md`, roadmap et décisions dans `docs/IDEES.md`.

## Priorités produit

- **Le jeu quotidien d'abord.** Aucune fonctionnalité de la V2 ou V3 (grille, comptes, Strava) tant que le daily n'est pas en ligne et testé.
- **Aucune connexion requise** pour jouer. Pas de collecte de données personnelles. Au lancement public, seulement des résultats anonymes.
- Tableau de bord `/stats` : réservé au créateur, authentification HTTP Basic avec `STATS_MOT_DE_PASSE` (variable Vercel). Sans elle, 404 en ligne ; en développement il s'ouvre avec des chiffres fictifs si la base manque. Ne jamais le lier depuis le jeu.
- Statistiques de jeu : `POST /api/evenement` → table `evenements` (Neon), **sans identifiant, cookie ni IP**. Toute nouvelle colonne se vérifie avec : « peut-on reconnaître ou suivre un joueur ? ». Les mentions légales décrivent ce qui est envoyé. Requêtes de lecture dans `docs/STATS.md`.
- **Sur ordinateur, tout tient dans un écran sans défiler** (dès 960×600 : profil à gauche, jeu à droite). Toute modification de la page se vérifie à 1366×650 (portable + barre du navigateur) : `document.documentElement.scrollHeight - innerHeight` doit rester à 0. Écran de fin : deux colonnes, profil et résumé (score, partage) à gauche, photo puis textes à droite. Si un texte très long ne tient vraiment pas (petite fenêtre), la page défile en dernier recours : un texte n'est jamais coupé.
- **Sur téléphone, la partie en cours tient dans l'écran** (375×667 au départ, 375×812 avec deux essais) : le profil prend la hauteur qui reste, sans descendre sous 150 px. L'écran de fin défile. Se vérifie avec `scrollHeight - innerHeight`.
- **Le profil est la vitrine** : c'est lui qui est partagé. Toute modification de `ProfilCol.svelte` se vérifie à l'œil, sur bureau et à 375 px de large (voir « Vérifier visuellement »).

## Données

- `data/recits.json` (histoire + anecdote), `data/clins-doeil.json` (easter eggs du créateur) et `data/photos.json` (photos choisies) sont **écrits à la main** et facultatifs. Les textes de `recits.json` (« Le rétro-pédalage » = `histoire`, « Radio-Tour » = `anecdote`, une puce par ligne au format `• Titre : texte`) sont **ceux du créateur** : les recopier tels quels, sans vérification ni réécriture imposée (décision du 25/11/2026). Ne jamais inventer un texte ni un easter egg à la place du créateur. Une vidéo YouTube dans `lien` s'affiche avec sa vignette si elle est copiée dans `static/videos/<id>.jpg` (depuis `https://i.ytimg.com/vi/<id>/mqdefault.jpg`) : le joueur ne contacte YouTube que s'il clique.
- `data/calendrier.json` (col de chaque étape) est **généré et figé** par `pipeline/calendrier.py` : les étapes déjà programmées ne bougent jamais, les nouveaux cols s'ajoutent à la suite. Ne jamais retirer de `cols.json` un col déjà programmé. Date de lancement : `LANCEMENT` dans `calendrier.py` (étape 1 = `ARCHIVES` jours avant : 18/11/2026).
- `data/cols.json` est **généré** par `pipeline/build_cols.py`. Ne jamais l'éditer à la main : corriger le pipeline ou ses constantes de curation (`FORCER`, `EXCLURE`, `VERSANT`, `VERSANT_MANUEL`, `CORRECTIONS`, `ZONE_FORCEE`, `DIFFICULTE_FORCEE`), puis relancer.
- Les cols hors des listes du Tour (Lure, Gineste : clins d'œil du créateur ; Stelvio retiré pour le moment, en commentaire) passent par `COLS_MANUELS` dans `build_cols.py` (hors de France, `alti_brouter` remplace l'altimétrie IGN) et se placent un jour précis avec `IMPOSES` dans `calendrier.py`.
- Toute correction manuelle porte sa source et sa date en commentaire.
- Sources autorisées : Wikipédia (CC BY-SA), OSM (ODbL), IGN Géoplateforme, BRouter. Photos : Wikimedia Commons, et pour combler une photo absente ou mauvaise, Mapillary, KartaView, Panoramax, Geograph ou Flickr sous licence Creative Commons autorisant la réutilisation, toujours avec auteur et licence affichés.
- **Interdit d'aspirer** Climbfinder, ProCyclingStats, cols-cyclisme.com, CyclingCols ou PJAMM : leurs CGU l'interdisent. On peut les consulter à la main pour vérifier un chiffre.
- Les API publiques se ménagent : requêtes en série, cache disque (`pipeline/.cache/`), nouvelles tentatives sur 429 et 5xx. User-Agent générique, sans e-mail ni nom personnel.

## Anti-triche (règle de sécurité)

- La liste complète des cols avec leurs profils ne doit **jamais** partir au client hors du labo. Elle reste dans `src/lib/server/`.
- Le client reçoit le profil du jour **relatif au pied** (pied = 0), ses stats et la liste `{id, nom, massif}` pour la recherche. Rien d'autre : pas de coordonnées, pas d'altitude absolue.
- Les essais sont corrigés par `POST /api/essai`. La révélation (`revelation()` dans `lib/server/jeu.ts`) n'est renvoyée que si le col est trouvé, au dernier essai (3e) ou sur abandon (`POST /api/abandon`). Les indices (`INDICES`, au choix, chacun avec son coût en points) passent par `POST /api/indice`.
- Les 4 propositions du mode facile ne sont jamais dans les données de la page : elles passent par `POST /api/facile`, à la demande.
- `verifierNumero` accepte le col du jour et les archives, et **refuse les cols à venir** : ils trahiraient les réponses des jours suivants.
- Stats : seul le col du jour compte, une seule fois (`dernierCompte`). Les archives et les parties rejouées ne modifient rien.
- Toute nouvelle donnée envoyée au client se vérifie avec : « un joueur peut-il en déduire le col du jour ? »
- En mode `jeu`, le profil n'affiche que des altitudes relatives au pied. Une graduation absolue trahirait l'altitude du col.
- La route `/labo` (et `/labo/photos`, `/labo/revue`) envoie tout au client : elle ne répond qu'en développement (`routes/labo/+layout.server.ts`), 404 en ligne. `/labo/revue` relit les étapes dans l'ordre du calendrier (textes, photo, alternatives) et écrit `data/photos.json` : ses actions refont elles-mêmes le garde-fou `dev`.

## Code

- Langue : identifiants métier, commentaires et textes de l'interface **en français** (`profil`, `troncons`, `versant`). Mots-clés et API techniques en anglais.
- Svelte 5 avec runes uniquement (`$state`, `$derived`, `$props`). Pas de store Svelte 4.
- Imports : les alias `#lib/...` exigent l'extension (`#lib/themes.ts`, `#lib/ProfilCol.svelte`).
- Le plus petit changement qui marche : pas d'abstraction, d'option ni de dépendance « pour plus tard ».
- Tout raccourci assumé porte un commentaire `// shortcut: <limite>, <quand y revenir>`.
- Couleurs en OKLCH, jamais `#000` ni `#fff`. La rampe de pente garde une luminosité décroissante, pour rester lisible par les daltoniens, et chaque tronçon affiche son %.
- Respecter `prefers-reduced-motion`.

## Identité visuelle (décidée)

- Ambiance **carte topo** : papier IGN, courbes de niveau, encre brune. Variables dans `src/app.css`, rampe de pente dans `src/lib/theme.ts`.
- Police unique : Barlow Semi Condensed. Les titres et actions sont en italique gras, comme le mot du logo.
- Accents tirés du logo : **jaune maillot** (`--jaune`, action principale : partager) et **bleu glacier** (`--bleu`, liens et focus).
- Le logo (`static/logo.webp`) se pose en `mix-blend-mode: multiply` sur le papier. Pour le régénérer, partir de `docs/marque/logohorscat.jpg`.
- Textes de l'interface : tutoiement, phrases courtes, pas de tiret cadratin.

## Tests

- Logique non triviale = un test. Python : `cd pipeline && python -m pytest`. TypeScript : `npm test`.
- Avant chaque commit : `npm run check`, `npm test` et les tests du pipeline s'il a changé.

## Vérifier visuellement

```bash
npm run dev -- --port 5199
# vrai viewport mobile (Chrome headless seul ne descend pas sous ~500 px de large)
npx -y playwright@1.56.1 screenshot --channel=chrome --viewport-size="375,812" --full-page --wait-for-timeout=2500 "http://localhost:5199/labo?col=col-du-tourmalet&mode=jeu" capture.png
```

`/labo?col=<id>&mode=jeu|revele` affiche un col précis (ids dans `data/cols.json`).

Pour jouer une partie complète automatiquement (mobile, essais, fin, rechargement), utiliser `playwright-core` avec `chromium.launch({ channel: 'chrome' })`. Le Chrome installé suffit, pas besoin de télécharger de navigateur.

## Git

- Branche `main`, commits en français, à l'impératif, un sujet par commit.
- Ne jamais committer `pipeline/.cache/`, `node_modules/` ni `.env*`.
- Dépôt GitHub **privé** (`horscat`).
