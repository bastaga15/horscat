# HorsCat : règles du projet

Jeu quotidien : deviner un col français à partir de son profil. Vue d'ensemble dans `README.md`, roadmap et décisions dans `docs/IDEES.md`.

## Priorités produit

- **Le jeu quotidien d'abord.** Aucune fonctionnalité de la V2 ou V3 (grille, comptes, Strava) tant que le daily n'est pas en ligne et testé.
- **Aucune connexion requise** pour jouer. Pas de collecte de données personnelles. Au lancement public, seulement des résultats anonymes.
- **Le profil est la vitrine** : c'est lui qui est partagé. Toute modification de `ProfilCol.svelte` se vérifie à l'œil, sur bureau et à 375 px de large (voir « Vérifier visuellement »).

## Données

- `data/cols.json` est **généré** par `pipeline/build_cols.py`. Ne jamais l'éditer à la main : corriger le pipeline ou ses constantes de curation (`FORCER`, `EXCLURE`, `VERSANT`, `VERSANT_MANUEL`, `CORRECTIONS`), puis relancer.
- Toute correction manuelle porte sa source et sa date en commentaire.
- Sources autorisées : Wikipédia (CC BY-SA), OSM (ODbL), IGN Géoplateforme, BRouter.
- **Interdit d'aspirer** Climbfinder, ProCyclingStats, cols-cyclisme.com, CyclingCols ou PJAMM : leurs CGU l'interdisent. On peut les consulter à la main pour vérifier un chiffre.
- Les API publiques se ménagent : requêtes en série, cache disque (`pipeline/.cache/`), nouvelles tentatives sur 429 et 5xx. User-Agent générique, sans e-mail ni nom personnel.

## Anti-triche (règle de sécurité)

- La liste complète des cols avec leurs profils ne doit **jamais** partir au client hors du labo. Elle reste dans `src/lib/server/`.
- Le client reçoit le profil du jour sans nom ni altitude absolue, plus la liste des noms pour l'autocomplétion. Les indices sont calculés côté serveur.
- En mode `jeu`, le profil n'affiche que des altitudes relatives au pied. Une graduation absolue trahirait l'altitude du col.
- La route `/labo` envoie tout au client : elle doit être retirée ou protégée avant le lancement public (marquée `shortcut:`).

## Code

- Langue : identifiants métier, commentaires et textes de l'interface **en français** (`profil`, `troncons`, `versant`). Mots-clés et API techniques en anglais.
- Svelte 5 avec runes uniquement (`$state`, `$derived`, `$props`). Pas de store Svelte 4.
- Imports : les alias `#lib/...` exigent l'extension (`#lib/themes.ts`, `#lib/ProfilCol.svelte`).
- Le plus petit changement qui marche : pas d'abstraction, d'option ni de dépendance « pour plus tard ».
- Tout raccourci assumé porte un commentaire `// shortcut: <limite>, <quand y revenir>`.
- Couleurs en OKLCH, jamais `#000` ni `#fff`. La rampe de pente garde une luminosité décroissante, pour rester lisible par les daltoniens, et chaque tronçon affiche son %.
- Respecter `prefers-reduced-motion`.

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

## Git

- Branche `main`, commits en français, à l'impératif, un sujet par commit.
- Ne jamais committer `pipeline/.cache/`, `node_modules/` ni `.env*`.
- Dépôt GitHub **privé** (`horscat`).
