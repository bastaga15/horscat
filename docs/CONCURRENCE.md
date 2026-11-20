# HorsCat — revue de la concurrence (novembre 2026)

Instantané fait à partir de recherches web. **Résultat principal : aucun jeu quotidien grand public où l'on devine un col français à partir de son profil n'a été trouvé.** La place semble libre.

## 1. Concurrents directs ou proches (jeux vélo quotidiens)

| Nom | Ce que c'est | Recouvrement avec HorsCat | Lien |
|---|---|---|---|
| **KOM Club** (Belgique) | 3 énigmes quotidiennes, 6 essais chacune : un segment ou une montée, un coureur, une course WorldTour. La montée se devine par comparaison de la longueur, de la pente et du D+. | **Le plus proche.** C'est probablement le « jeu belge » dont tu te souvenais. Le site est rendu en JavaScript et n'a pas pu être lu en détail : **à tester dans un navigateur** (profil affiché ? quelles montées ?) | [komclub.allhero.be](https://komclub.allhero.be/) |
| **BikeGrid** (Escape Collective) | Grille quotidienne façon Immaculate Grid, avec des coureurs pros. Les réponses rares rapportent plus. | Le format grille, mais sur des coureurs et non des cols. **Compte Escape Collective obligatoire.** C'est de la friction, donc un argument pour HorsCat. | [escapecollective.com](https://escapecollective.com/bikegrid-is-here-to-test-your-cycling-knowledge/) |
| **Bikle** | Wordle avec des noms de cyclistes de 5 lettres. Projet italien (blog Bidon), sans but lucratif. | Le daily vélo, mais sur des mots. Il a eu de la presse en 2022 (Cyclingnews, Cycling Weekly), ce qui montre l'appétit pour le genre. | [cyclingnews](https://www.cyclingnews.com/news/play-bikle-the-cycling-version-of-wordle) |
| **Guess The Rider** | Deviner un coureur pro à partir d'indices, tous les jours | Coureurs uniquement | [guesstherider.com](https://guesstherider.com/) |
| **Quiz photo PCS** | Deviner le coureur sur une photo | Coureurs uniquement | [procyclingstats.com/quiz.php](https://procyclingstats.com/quiz.php) |
| **Kahoot « Guess the stage » TdF 2026** | Quiz d'étapes du Tour | Ponctuel, pas un daily installé | [kahoot.com/discover/en/tdf](https://kahoot.com/discover/en/tdf) |

> ℹ️ **Format grille, les références** : **Métrodoku** (grille 3×3 quotidienne de stations du métro parisien, faite à la main par Jean David : [paris.fr](https://www.paris.fr/pages/3-questions-a-jean-david-createur-du-jeu-metrodoku-35266)) et **Tubedoku**, son équivalent londonien ([Time Out](https://www.timeout.com/london/news/tubedoku-how-to-play-the-addictive-new-london-underground-game-102325)). **« Bergdoku »** : aucune trace trouvée, le jeu belge est probablement KOM Club.

## 2. Concurrents du futur « Letterboxd des cols » (V3)

| Nom | Ce que c'est | Lien |
|---|---|---|
| **ColQuest** | App iOS et Android façon Pokémon : connexion Strava, inventaire des cols déjà franchis, quêtes par région (3784 cols, 545 quêtes), classement. Gratuite avec un Premium à environ 25 $/an. Présentée comme l'héritière du Club des Cent Cols. | [Bike Café](https://bike-cafe.fr/2026/07/avec-colquest-je-me-suis-transforme-en-pokemon-cycliste-a-la-quete-dune-col-lection-de-sommets/) · [App Store](https://apps.apple.com/de/app/colquest/id6743229570) |
| **myCols** | Collection de cols (environ 8000), synchro Strava, Garmin et Wahoo, bucket list. Pas de KOM : franchir le col suffit. | [Cycling Weekly](https://cyclingweekly.com/products/now-theres-an-app-for-col-bagging-but-theres-no-kom-or-qom-mycols-is-for-collecting-climbs-rather-than-competing-up-them) · [mycols.app](https://mycols.app/de/haeufige-fragen) |
| **Summit Bag** | Détecte les sommets et cols franchis à partir des activités Strava | [summitbag.com](https://summitbag.com/about) |
| **cols-cyclisme.com** | Base communautaire : environ 3800 ascensions dont 2507 en France, avec profils, photos et témoignages. Les membres déclarent leurs montées et leurs temps. | [cols-cyclisme.com](https://cols-cyclisme.com) |

➡️ **Le créneau « collection de cols et Strava » est déjà occupé** par ColQuest et myCols. En V3, HorsCat devra se différencier, par exemple avec les notes et avis façon Letterboxd, le côté social, ou le lien avec le jeu, plutôt que le simple comptage.

## 3. Sources de données

| Source | Contenu | Licence / limites |
|---|---|---|
| **OpenStreetMap** (Overpass, `mountain_pass=yes`) | Nom, coordonnées, altitude des cols | ODbL : attribution obligatoire, partage à l'identique si on publie la base dérivée |
| **API IGN Géoplateforme – calcul altimétrique** | Altitude de points et **profil altimétrique le long d'une ligne** (RGE ALTI / BD ALTI). Doc Swagger : `data.geopf.fr/altimetrie/swagger-ui/index.html` | Environ 5 requêtes/s par IP. Conditions d'usage à vérifier. [data.gouv.fr](https://www.data.gouv.fr/dataservices/api-geoplateforme-calcul-altimetrique) |
| **OSRM / OpenRouteService** | Tracé routier entre le pied et le sommet du col | ORS demande une clé gratuite |
| **Wikidata / Wikipedia** | Massif, département, passages au Tour | CC0 (Wikidata), CC BY-SA (Wikipedia) |
| **Wikimedia Commons / Mapillary** | Photos géolocalisées pour le mode « vue au sommet » | CC BY-SA, attribution obligatoire |
| **ProCyclingStats** (`/climb/...`) | Fiches de montées du pro (ex. [Plateau de Beille](https://procyclingstats.com/climb/plateau-de-beille)), utiles pour la contrainte « au Tour » | Pas de licence ouverte. Consultation uniquement, ne pas aspirer. |
| **Climbfinder** (climbfinder BV, Pays-Bas) | La référence vélo pour les profils et les stats par versant | CGU : « It is not permitted to copy, distribute, or make public information from the Services [...] without prior written permission from ClimbFinder, except for personal use. » Les bases de données sont explicitement couvertes par leurs droits. Aucune API ni widget d'intégration public. **On peut consulter le site à la main pour vérifier nos chiffres. Pas d'aspiration, pas de republication.** Piste : leur proposer un partenariat (lien « voir sur Climbfinder » sur chaque col révélé) via le contact de leur page /en/team. |
| **cols-cyclisme.com, CyclingCols, PJAMM** | Profils et statistiques de référence | Pas de licence ouverte. **Ne pas aspirer.** On peut s'en servir à la main pour vérifier nos profils calculés. |

## 4. Code GitHub réutilisable

| Repo | Intérêt |
|---|---|
| [stevehollx/climb-analyzer](https://github.com/stevehollx/climb-analyzer) | Python : croise les routes OSM avec l'élévation OpenTopoData pour détecter et classer les montées. C'est la base d'inspiration la plus proche du pipeline V1. |
| Clones de Worldle et Wordle (ex. [xem/MiniWordle](https://github.com/xem/MiniWordle) en CC0) | Logique du daily, partage par emojis, cap et distance. **Vérifier la licence de chaque repo** : [Hugo0/wordle](https://github.com/Hugo0/wordle/) est en PolyForm Noncommercial, donc interdit pour un usage commercial. |

⚠️ **Risque juridique** : le NYT a fait retirer environ 2000 clones de Wordle via des DMCA ([source](https://www.gfinityesports.com/article/2000-wordle-clones-removed-dmca-takedown)). Il ne faut reprendre ni le nom ni l'interface de Wordle (grille de lettres, couleurs identiques). La mécanique « deviner en N essais avec indices » n'est pas protégée, l'apparence l'est.

## 5. Conclusion

1. **Le profil altimétrique à deviner est libre.** Seul KOM Club s'en approche, à vérifier en jouant une partie.
2. **Atout d'HorsCat** : centré sur la France, en français, sans compte, avec le profil coloré façon Tour, un objet visuel que les cyclistes reconnaissent.
3. **Le format grille est validé** par Métrodoku, BikeGrid et Tubedoku, mais personne ne l'a fait avec des cols : bon candidat pour la V2.
4. **Pour la V3, attention** : ColQuest et myCols ont de l'avance sur la collection de cols synchronisée avec Strava.
