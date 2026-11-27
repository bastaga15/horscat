# HorsCat — idées & roadmap

> Le jeu quotidien des cols français. On devine un col à partir de son profil, de sa position ou de la vue au sommet.
> Nom : **HorsCat**, pour « Hors Catégorie », la catégorie au-dessus de la 1re pour les cols du Tour.

Légende : `[ ]` à faire · `[~]` en cours · `[x]` fait · `[?]` à trancher

---

## Principes (garde-fous)

- **Le jeu quotidien d'abord.** Si le daily ne prend pas, rien d'autre n'aura de trafic.
- **Aucune connexion requise.** Un clic depuis WhatsApp ou Strava, une partie en 30 s, puis on partage.
- **Des cols connus au lancement.** Si un inconnu tombe le jour 2, le joueur quitte le jeu.
- **Croissance organique, pas Google Ads.** Personne ne cherche « jeu deviner col » sur Google.

---

## V1 : MVP « Profil du jour » (cible : 1 week-end, 10 à 15 h)

- [x] **Pipeline de données (Python), automatique** : **30 cols pour commencer**, 150 à 250 ensuite. Code : `pipeline/`, commande `python build_cols.py`, sortie `data/cols.json`.
  - Sélection : quotas par massif (11 Alpes, 9 Pyrénées, 3 Massif central, 3 Vosges, 3 Jura), classement par passages au Tour depuis 1980, plus le Ventoux ajouté d'office. Versant par défaut : celui qui a le plus de D+ parmi ceux à 5 % de moyenne ou plus. Curation manuelle via `FORCER`, `EXCLURE` et `VERSANT` dans `build_cols.py`.
  - Les points d'altitude aberrants (tunnels, ponts) sont corrigés par interpolation
  - [x] Revue humaine des cols signalés : Saisies et Berthiand corrigés d'après les chiffres Climbfinder (relevés à la main), arrivée Super Planche validée
  - [x] Puy de Dôme (route à péage reconstituée à partir des voies OSM) et Pas de Peyrol (par Dienne) ajoutés d'office : 32 cols
  - [ ] Pas de Peyrol : le versant de Dienne fait 12,4 km à 4,1 %, plat au début. À vérifier sur Climbfinder ; peut-être ne garder que le final.
  - [ ] Liste : pages Wikipédia FR « Liste des ascensions du Tour de France dans les Alpes / Pyrénées / Vosges / Jura… » (tableaux avec catégorie, altitude, années, **nombre de passages**). On trie par nombre de passages et on prend le top 30.
  - [ ] Fiche de chaque col : `{{Infobox Col}}` de Wikipédia, qui donne les coordonnées du sommet, le massif et, pour chaque versant, la ville de départ, la longueur et les pentes moyenne et max
  - [ ] Tracé : BRouter (profil `fastbike`) de la ville de départ jusqu'au sommet, puis on ne garde que les N derniers km, N étant la longueur donnée par l'infobox
  - [ ] Altitudes : API IGN Géoplateforme (`elevation.json`, ressource `ign_rge_alti_wld`), un point tous les 100 m
  - [ ] Contrôle : si l'écart avec la longueur et la pente moyenne de Wikipédia dépasse 10 %, le col est signalé pour correction manuelle
  - [ ] Sortie : `cols.json`, qui est la base de données de la V1
  - ✅ Testé le 20/11/2026 :
    | Col | Mesuré (BRouter + IGN) | Référence |
    |---|---|---|
    | Ventoux (Bédoin) | 21,7 km, 7,2 %, 1603 m de D+ | 21,5 km, 7,5 %, 1610 m |
    | Tourmalet (Luz) | 18,2 km, 7,6 % | 18,3 km, 7,7 % (Wikipédia) |
    | Alpe d'Huez | 15,4 km, 7,1 % | 13,8 km, 8,1 % |

    L'écart de l'Alpe d'Huez vient du point de départ placé trop tôt (1,6 km de plat), d'où la règle « garder les N derniers km ».
  - Pièges : l'API IGN refuse `"zonly": true` en booléen JSON, il faut la chaîne `"true"`. L'altitude SRTM fournie par BRouter surestime le D+ de 5 à 15 %, on utilise l'IGN.
- [x] **Front (SvelteKit)** : page de jeu `/` jouable (20/11/2026)
  - [x] Profil SVG, ambiance **carte topo** retenue (`src/lib/ProfilCol.svelte`, `src/lib/theme.ts`). Mode jeu : altitudes relatives au pied, sommet masqué. Tronçons de 500 m, 1 km ou 2 km selon la largeur de l'écran.
  - [x] Logo (`docs/marque/logohorscat.jpg`, version web `static/logo.webp`), favicon, fond en courbes de niveau
  - [x] Recherche avec suggestions, sans accents ni tirets (`src/lib/Recherche.svelte`, combobox accessible). Pas de Fuse.js : 30 lignes suffisent.
  - [x] Indices : distance, boussole vers le bon col, écart d'altitude, pastille « Bon massif »
  - [x] **3 essais** (6 au départ, trop généreux), révélation (nom, massif, départ, altitude, profil en altitudes réelles, lien Wikipédia)
  - [x] Indices à la demande, gratuits mais comptés dans le partage (💡) : catégorie (meilleure au Tour), puis massif, puis altitude du sommet, puis ville de départ
  - [x] Recherche : le début d'un massif (« alp », « pyr ») liste tous ses cols, après ceux dont le nom correspond ; liste défilante
  - [x] Abandon (confirmation en deux clics, compte comme une défaite)
  - [x] Ordinateur : tout tient dans l'écran sans défiler (vérifié à 1366×650, 1440×790, 1920×950) ; règles dans une bulle (popover)
  - [ ] Décider si un indice doit coûter un essai (aujourd'hui gratuit)
  - [x] Rejouer une carte (efface la partie locale ; les stats ne comptent chaque carte qu'une fois)
  - [x] Archives `/archives` : toutes les cartes passées, rejouables, avec leur état (trouvé, raté, abandon, en cours). Elles ne comptent pas dans les stats.
  - [ ] **Le jour du lancement** : mettre `LANCEMENT` (pipeline/calendrier.py) à la bonne date, supprimer `data/calendrier.json` et relancer `python calendrier.py`. L'étape 1 tombe 5 jours avant : 5 étapes précédentes jouables dès le premier jour.
  - [x] Stats, série, record, partie en cours : localStorage (résiste au rechargement)
  - [x] Partage : `HorsCat n°3 · 3/6 🏔️` + une ligne par essai (carré de proximité, flèche, km). Feuille de partage native sur mobile, presse-papier sinon.
  - [x] Compte à rebours jusqu'au col suivant (minuit, heure de Paris)
  - [x] Bouton « Mes stats » pendant la partie (bulle à côté du choix du mode, 27/11/2026)
  - [ ] Image de partage (Open Graph) avec le profil du jour
- [x] **Données & API** : pas de Postgres en V1. `cols.json` reste côté serveur. Le profil du jour (relatif) et la liste des noms passent par le `load` de la page, les essais par `POST /api/essai`. Postgres arrivera dès que des joueurs écriront des données (résultats anonymes au lancement public, comptes en V3), pas en fonction du nombre de cols : le JSON tient sans problème jusqu'à environ 3000 cols.
- [x] **Col du jour** : n°1 = 21/10/2026 (date de test, voir plus haut), un col par jour à minuit heure de Paris, ordre mélangé de façon déterministe
  - [x] Calendrier figé (`data/calendrier.json`, `pipeline/calendrier.py`) : ajouter un col ne change plus les étapes passées
- [ ] **Déploiement sur Vercel** (`adapter-vercel`), en projet séparé du site principal
  - Phase de test : sous-domaine `horscat.lectech.fr` (un enregistrement DNS, aucune modification du site lectech.fr)
  - Lancement : on ajoute `horscat.fr` au même projet Vercel, avec une redirection 301 depuis le sous-domaine
- [ ] **Données joueurs, V1** : rien de personnel. Vercel Web Analytics pour les visites, et retours directs des testeurs.
- [ ] **Données joueurs, au lancement public** : route `/api/result` qui enregistre de façon anonyme (date, col, nb d'essais, trouvé ou non). Ça alimente « X % des joueurs ont trouvé aujourd'hui » et la mesure de rétention. C'est la première vraie base de données : Postgres via Neon, branché depuis Vercel.
- [x] **Anti-triche léger** : la réponse n'apparaît ni dans le bundle ni dans les données de la page ; correction côté serveur. Limite assumée : annoncer le dernier essai d'emblée révèle le col, comme l'abandon.
  - [x] `/labo` fermé hors développement (404 en ligne)
- [ ] **Lancement** : r/pedale, r/peloton, X vélo FR, groupes WhatsApp de club, forums vélo

## Prochaines idées (20/11/2026)

- [x] **Zones** : « Alpes » coupé en « Alpes du Nord » et « Alpes du Sud et Provence » (le Ventoux n'est pas un col savoyard). Izoard et Vars ajoutés d'office pour que la zone sud ne contienne pas le Ventoux seul (sinon l'indice massif le trahit). Base : 34 cols.
- [x] **Difficulté de chaque col** : notoriété = rang des passages au Tour depuis 1980 + rang des vues Wikipédia FR sur 12 mois (API Pageviews). Tiers : 13 faciles, 10 moyens, 11 experts. Ventoux forcé en facile (sa page « Cyclisme au mont Ventoux » est moins vue que la montagne).
  - [x] Calendrier façon mots croisés du NYT : facile lundi-mardi, moyen mercredi-vendredi, expert le week-end ; pas de répétition dans un niveau avant d'en avoir fait le tour
  - [x] Niveau du jour dans le cartouche (▲▲▲)
- [x] **Mode facile** : même col, massif donné, 4 propositions (3 leurres du même massif ou les plus proches), 2 essais, 30/15 pts ; compte dans la série en jaune depuis le 27/11/2026 (comme le classique, sur l'étape du jour) ; servi à la demande par `POST /api/facile`
- [x] **Indices au choix avec points** : difficulté (catégorie) −10, massif −15, sommet −20, départ −40. Score : 100/70/40 selon l'essai, plancher 5, 0 si raté. Points en jeu affichés en direct.
- [x] **Carte du col à la révélation** (la carte postale à timbre a été abandonnée : la photo doit primer) : la plus belle photo en grand, « Le rétro-pédalage », « Radio-Tour », P.-S. manuscrit du créateur. Colonne de droite élargie en fin de partie.
  - Photos : le pipeline (`pipeline/photos.py`) parcourt la catégorie Commons du col (Wikidata P373) et ses sous-catégories, puis classe : labels Featured / Quality / Valued, définition, paysage ; panneaux, cartes, profils et statues écartés. Choix manuel possible dans `data/photos.json` (`{ "<id>": "<fichier Commons>" }`), à partir de `/labo/photos`.
  - Textes : `data/recits.json`, `histoire` (« Le rétro-pédalage ») + `anecdote` (« Radio-Tour », une puce par ligne), écrits par le créateur depuis le 25/11/2026 (plus de vérification Wikipédia). À relire : Aravis et Berthiand (plats), Tourmalet (chute d'anecdote inventée), Aubisque (légende de l'ours, signalée « non sourcée » par Wikipédia), Néronne, Entremont, Azet (pages pauvres).
  - Easter eggs : `data/clins-doeil.json`, `{ "<id>": "texte" }`, écrits par le créateur. Un seul pour l'instant (Tourmalet).
- [ ] **Mode photo** (V2) : deviner le col depuis la vue au sommet (panneau flouté), comme jeu du jour séparé, ou comme dernier indice (photo floutée).

## V2 : rétention (si la V1 prend)

- [ ] **Multi-versants** : un même col a un profil très différent selon le côté par lequel on le monte (Galibier par le Télégraphe ou par le Lautaret, Ventoux par Bédoin ou par Sault). C'est le mode pour les puristes.
- [ ] **Mode grille 3×3** (façon Tubedoku ou Immaculate Grid) : chaque case doit être remplie par un col qui respecte la contrainte de sa ligne et celle de sa colonne. Exemples de contraintes : « > 2000 m », « Pyrénées », « au Tour 2025 », « pente moy. > 8 % ».
- [ ] **Mode « vue au sommet »** : photos géolocalisées de Wikimedia Commons ou de Mapillary, avec le panneau du col flouté
- [ ] **Mode carte** : deviner le col à partir de sa position, sur une carte vierge ou en relief
- [ ] **Mode « deviner le coureur »** : indices comparés à chaque essai (nationalité, équipe, âge, spécialité, victoires sur les GT et les monuments), façon LoLdle
  - ⚠️ Le créneau est déjà occupé (Bikle, Guess The Rider, KOM Club, BikeGrid, quiz PCS). À ne faire qu'en bonus, après les modes « cols ».
  - Variante plus originale, liée aux cols : « qui a gagné au sommet de ce col ? »
- [ ] « Mes cols grimpés », gardés en local
- [ ] Archives des défis passés

## V3 : produit (si plusieurs centaines de joueurs réguliers)

- [ ] **« Letterboxd des cols »** : noter et commenter les cols grimpés, tenir une bucket list
- [ ] Connexion Strava pour importer automatiquement les cols franchis et les meilleurs temps
  - ⚠️ L'API Strava limite les nouvelles apps à 1 athlète jusqu'à une revue manuelle par Strava, et les quotas de requêtes sont bas
  - ⚠️ Des concurrents existent déjà sur ce créneau : **ColQuest** et **myCols** (voir [CONCURRENCE.md](CONCURRENCE.md)). Il faudra se différencier, par exemple avec le côté jeu et communauté plutôt que le pur comptage de cols.
- [ ] Ligues privées entre potes ou par club Strava, avec un lien de classement et sans compte
- [ ] Base de données : Supabase ou Postgres

---

## Domaine & mesure d'audience

- **Décision : un seul domaine** avec un chemin par jeu (`horscat.fr/profil`, `/grille`, `/coureur`), un menu commun et un lien « joue aussi aux autres modes » à la fin de chaque partie
- Analytics sans cookie (Cloudflare Web Analytics, Plausible ou Umami), donc sans bandeau RGPD, avec des événements par mode : partie commencée, finie, partagée
- On ne sépare un mode sur son propre domaine que s'il attire un public clairement différent et qu'il décolle tout seul

## Monétisation (seulement si le trafic est là)

- [ ] Bouton « Offre-moi un bidon » (Buy Me a Coffee ou un lien de paiement Stripe)
- [ ] Affiliation discrète : GPX sur Komoot, marques de nutrition ou d'équipement vélo
- [ ] Achat unique (~3 €) : archives illimitées et ligues privées
- [?] Test pub sur Meta ou TikTok (~20 €, vidéo de 10 s « Tu connais vraiment les cols du Tour ? »), et non Google Ads

## Intérêt technique (pour le CV)

- Pipeline SIG : OSM, MNT IGN, recalcul de profils
- Génération procédurale de SVG ou Canvas
- Défi quotidien sans état, sans fuite de la réponse côté client
- Mécaniques de partage et de viralité

## Questions ouvertes

- [?] Choisir le défi du jour : liste ordonnée fixe, ou tirage déterministe seedé sur la date ?
- [?] Quel versant par défaut en V1 ? Le plus « Tour de France » ?
- [?] Domaine : horscat.fr / horscat.com / horscat.cc ? (disponibilité non vérifiée)
- [?] Interface en français uniquement, ou FR + EN dès la V1 ? Le public vélo étranger connaît les grands cols français.
- [?] Licences : la base OSM est sous ODbL (attribution obligatoire, et partage à l'identique pour une base dérivée publiée)
