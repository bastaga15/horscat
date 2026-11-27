# Statistiques de jeu

Les événements anonymes arrivent dans la table `evenements` de la base Neon (reliée au projet Vercel, variable `DATABASE_URL`). Une ligne par événement, **sans identifiant** : on compte, on ne suit personne.

| Colonne | Contenu |
|---|---|
| `recu` | date et heure de réception |
| `type` | `visite` (page ouverte), `debut` (1re action : essai, indice ou abandon ; pas de second `debut` quand on passe en gruppetto au milieu d'une partie classique, depuis le 27/11/2026), `fin`, `partage` |
| `page`, `origine`, `appareil`, `pays` | visites seulement : page (`jeu`, `etapes`, `mentions`), origine (nom de domaine du site, ou `reddit` / `linkedin` pour les liens courts ci-dessous ; vide si accès direct), `mobile` ou `ordinateur`, pays (en-tête Vercel) |
| `numero`, `du_jour` | l'étape, et si c'était l'étape du jour (calculé par le serveur) |
| `mode` | `classique` ou `facile` (gruppetto) |
| `trouve`, `essais` | résultat (`fin`, `partage`) |
| `indices` | clés des indices pris : `difficulte`, `massif`, `sommet`, `depart` |
| `duree_s` | du premier geste à la fin ; vide si la partie a repris après un rechargement |
| `serie` | la série du joueur après cette étape (étape du jour seulement, classique ou gruppetto depuis le 27/11/2026) |
| `rejouee` | partie du jour rejouée (ne compte pas dans les stats du joueur) |

**Liens courts** : `horscat.fr/reddit` et `horscat.fr/linkedin` redirigent vers le jeu (`/?o=reddit`), la page note la source dans `origine` (elle prime sur le site d'origine) puis efface `?o=` de l'adresse. Pas de cookie, rien de personnel : c'est le seul moyen de distinguer ces clics, les applications n'envoyant pas de site d'origine. Autres sources : compléter `SOURCES` dans `src/lib/site.ts` ; sans lien court, la visite reste « (direct) ».

**Robots** : `POST /api/evenement` lit le navigateur (User-Agent) pour écarter les robots connus (aperçus de liens, captures, moteurs, scripts) et répond `x-stats: robot` sans rien enregistrer. Le navigateur n'est jamais stocké. Les visites de robots déjà en base ne se distinguent pas : repérer des visites groupées sur quelques secondes, sans partie commencée.

## Le tableau de bord

`/stats` sur le site (ex. https://horscat.vercel.app/stats) : entonnoir visites, parties, victoires, partages ; durée médiane ; indices ; origines ; appareils et pays ; séries ; jour par jour ; étape par étape. Période au choix (24 h, 7 jours, 30 jours, tout).

Pour l'activer en ligne : Vercel, projet horscat, Settings, Environment Variables, ajouter `STATS_MOT_DE_PASSE` (un mot de passe long, pour Production), puis redéployer. Le navigateur demande un identifiant (n'importe lequel) et ce mot de passe. Sans la variable, la page répond 404.

## Lire les chiffres (requêtes SQL directes)

Dans la console Neon (projet horscat → SQL Editor), coller une requête.

**Remise à zéro du 26/11/2026** : le tableau de bord ignore les événements d'avant (tests entre amis, calendrier décalé), qui restent en base. Pour faire pareil ici, ajouter `AND recu >= '2026-11-26 00:00+01'` au `WHERE`. Côté joueurs, leurs stats perso ont été remises à zéro une fois (`remettreAZero` dans `src/lib/jeu.ts`) et ne comptent qu'à partir de l'étape 9.

**Le jour par jour : joueurs, réussite, abandons**
```sql
SELECT numero,
  count(*) FILTER (WHERE type = 'debut') AS parties,
  count(*) FILTER (WHERE type = 'fin') AS finies,
  round(100.0 * avg((trouve)::int) FILTER (WHERE type = 'fin'), 0) AS pct_trouve,
  count(*) FILTER (WHERE type = 'fin' AND NOT trouve AND essais < 3) AS voiture_balai
FROM evenements WHERE du_jour AND mode = 'classique' AND rejouee IS NOT TRUE
GROUP BY numero ORDER BY numero DESC;
```

**Combien tiennent une série**
```sql
SELECT serie, count(*) FROM evenements
WHERE type = 'fin' AND du_jour AND NOT rejouee
  AND recu > now() - interval '7 days'
GROUP BY serie ORDER BY serie;
```

**Durée médiane d'une étape, par niveau de difficulté du jour**
```sql
SELECT numero, percentile_cont(0.5) WITHIN GROUP (ORDER BY duree_s) AS duree_mediane_s, count(*)
FROM evenements WHERE type = 'fin' AND duree_s IS NOT NULL AND essais > 0  -- sans les abandons immédiats
GROUP BY numero ORDER BY numero DESC;
```

**Indices les plus pris**
```sql
SELECT indice, count(*) FROM evenements, unnest(indices) AS indice
WHERE type = 'fin' GROUP BY indice ORDER BY count(*) DESC;
```

**Qui partage : gagnants contre perdants**
```sql
SELECT trouve, count(*) AS partages FROM evenements WHERE type = 'partage' GROUP BY trouve;
```

**Gruppetto contre classique**
```sql
SELECT mode, count(*) FILTER (WHERE type = 'debut') AS parties,
  round(100.0 * avg((trouve)::int) FILTER (WHERE type = 'fin'), 0) AS pct_trouve
FROM evenements GROUP BY mode;
```

**D'où viennent les visites ?**
```sql
SELECT coalesce(origine, '(direct)') AS origine, count(*) AS visites
FROM evenements WHERE type = 'visite' AND page = 'jeu' AND recu > now() - interval '7 days'
GROUP BY 1 ORDER BY 2 DESC;
```

**Des visites aux parties : combien de visiteurs jouent vraiment ?**
```sql
SELECT count(*) FILTER (WHERE type = 'visite' AND page = 'jeu') AS visites,
  count(*) FILTER (WHERE type = 'debut') AS parties_commencees,
  count(*) FILTER (WHERE type = 'fin') AS parties_finies
FROM evenements WHERE recu > now() - interval '7 days';
```
Limite : une visite n'est pas une personne (pas d'identifiant) : un joueur qui revient dix fois compte dix visites. Les parties n'ont pas d'origine ; on ne peut donc pas savoir quelle origine joue le plus, seulement le total.

**Mobile ou ordinateur, et pays**
```sql
SELECT appareil, pays, count(*) FROM evenements WHERE type = 'visite' GROUP BY 1, 2 ORDER BY 3 DESC;
```
