# HorsCat

Le jeu quotidien des cols français : un profil altimétrique, trois essais pour trouver le col, des indices si besoin.

> Nom tiré de la catégorie « Hors Catégorie » des cols du Tour de France.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:5173 : le jeu ; /labo : relecture des profils
npm test             # tests unitaires (Vitest)
npm run check        # vérification des types (svelte-check)
```

Régénérer les données des cols (Python ≥ 3.11) :

```bash
pip install -r pipeline/requirements.txt
cd pipeline
python build_cols.py   # écrit data/cols.json puis complète data/calendrier.json (étapes figées) (environ 2 min au premier lancement, quasi instantané ensuite grâce au cache)
python -m pytest       # tests du pipeline
```

## Organisation

| Dossier | Contenu |
|---|---|
| `src/` | L'application SvelteKit (Svelte 5) |
| `src/lib/Jeu.svelte` | Une partie complète, pour le col du jour (`/`) et les archives (`/archives/[numero]`) |
| `src/routes/archives/` | Liste des cartes passées et pages d'archive |
| `src/routes/api/` | `essai` (correction, révélation en fin de partie), `indice` (indices à la demande), `abandon` |
| `src/routes/labo/` | Relecture des profils et des photos (outil interne : 404 hors `npm run dev`) |
| `src/lib/ProfilCol.svelte` | Le profil SVG « carte topo » coloré par pente, en mode `jeu` ou `revele` |
| `src/lib/profil.ts` | Géométrie du profil : tronçons, pentes, graduations (testée) |
| `src/lib/theme.ts`, `src/app.css` | Couleurs et styles de l'ambiance carte topo |
| `src/lib/CarteCol.svelte` | La carte de la révélation : photo, histoire, anecdote, easter egg |
| `src/lib/Recherche.svelte` | Champ de recherche avec suggestions (combobox accessible) |
| `src/lib/jeu.ts` | Logique client : recherche, partage, stats en localStorage (testée) |
| `src/lib/server/` | Code serveur uniquement : données des cols, col du jour, indices (testé). Les données complètes ne doivent jamais partir au client. |
| `static/` | Logo web, favicons, fond en courbes de niveau |
| `docs/marque/` | Logo original |
| `pipeline/` | Génération des données : Wikipédia → BRouter → IGN |
| `data/cols.json` | Données générées, versionnées (lues au build par l'app) |
| `data/recits.json`, `data/clins-doeil.json` | Histoire et anecdote de chaque col (prouvées par des extraits Wikipédia), easter eggs : écrits à la main |
| `data/photos.json` | Choix manuel des photos (écrit à la main) ; `data/photos-candidats.json` : candidates générées, voir `/labo/photos` |
| `docs/IDEES.md` | Roadmap et décisions |
| `docs/CONCURRENCE.md` | Revue de la concurrence et sources de données |
| `CLAUDE.md` | Règles de travail sur le projet |

## Comment sont faites les données

1. **Sélection** : les listes Wikipédia FR « Liste des ascensions du Tour de France dans les Alpes / Pyrénées / … », triées par nombre de passages depuis 1980, avec un quota par massif.
2. **Versant** : `{{Infobox Col}}` de chaque col (ville de départ, longueur, pentes). Par défaut, le versant au plus fort dénivelé.
3. **Tracé** : [BRouter](https://brouter.de) de la ville de départ au sommet, dont on garde les N derniers km.
4. **Altitudes** : [API altimétrie IGN Géoplateforme](https://www.data.gouv.fr/dataservices/api-geoplateforme-calcul-altimetrique) (RGE ALTI), un point tous les 100 m. Les points aberrants (tunnels, ponts) sont corrigés.
5. **Contrôle** : écart avec Wikipédia sur la pente moyenne, la pente max et l'altitude du sommet. Les écarts sont signalés pour une vérification manuelle.

La curation manuelle (cols forcés ou exclus, versant imposé, tracé par voies OSM, corrections) se fait dans les constantes en tête de `pipeline/build_cols.py`.

## Crédits et licences des données

- © les contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL (via BRouter et Overpass)
- Altimétrie : © IGN, Géoplateforme
- Listes et fiches des cols : Wikipédia, CC BY-SA 4.0
- Photos : Wikimedia Commons, auteur et licence affichés sur chaque carte postale
- Popularité : API Pageviews de Wikimedia

Ces crédits doivent apparaître sur le site public (page « à propos »).
