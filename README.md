<p align="center"><img src="docs/marque/logo-readme.png" alt="HorsCat" width="320" /></p>

<h1 align="center">HorsCat</h1>

<p align="center">The daily game of French mountain passes: one elevation profile, three tries to find the pass, hints if you need them.</p>

**Play it (in French): https://www.horscat.fr**

> The name comes from "Hors Catégorie", the toughest climb rating in the Tour de France.

The game and its texts are in French. This README is in English; the working notes in the repository (`docs/*.md`, `CLAUDE.md`) are written in French.

## What is interesting here

- **The answer never reaches the client.** The full list of passes and their profiles stays in `src/lib/server/`. The browser only receives today's profile relative to the foot of the climb (no coordinates, no absolute altitude). Guesses are checked by `POST /api/essai`, and the reveal is returned only when the pass is found, on the last try, or on give-up.
- **The data is built from open data by a Python pipeline**, not typed in: Wikipedia lists, BRouter routing, then IGN altimetry, with outlier correction and a cross-check against Wikipedia (see below).
- **A frozen calendar.** `data/calendrier.json` assigns a pass to each day. Past days never move, so adding or re-ranking passes cannot change an answer that was already played. Upcoming days are scheduled by weekday difficulty, easier early in the week and harder on weekends.
- **Tested and accessible.** Unit tests with Vitest on the client and server logic, pytest on the pipeline. The search field is an ARIA combobox (listbox, `aria-activedescendant`, keyboard navigation).

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173 : the game; /labo : profile review tool (dev only)
npm test             # unit tests (Vitest)
npm run check        # type checking (svelte-check)
```

Regenerate the pass data (Python 3.11 or later):

```bash
pip install -r pipeline/requirements.txt
cd pipeline
python build_cols.py   # writes data/cols.json, then extends data/calendrier.json (frozen stages). About 2 min on the first run, near-instant afterwards thanks to the cache
python -m pytest       # pipeline tests
```

## Layout

| Folder | Content |
|---|---|
| `src/` | The SvelteKit app (Svelte 5) |
| `src/lib/Jeu.svelte` | A full game, for today's pass (`/`) and the archives (`/archives/[numero]`) |
| `src/routes/archives/` | List of past cards and archive pages |
| `src/routes/api/` | `essai` (checks a guess, reveals the answer at the end of a game), `indice` (hints on demand), `abandon` |
| `src/routes/labo/` | Review of profiles and photos (internal tool: 404 outside `npm run dev`) |
| `src/lib/ProfilCol.svelte` | The "topographic map" SVG profile coloured by gradient, in `jeu` (playing) or `revele` (revealed) mode |
| `src/lib/profil.ts` | Profile geometry: segments, gradients, ticks (tested) |
| `src/lib/theme.ts`, `src/app.css` | Colours and styles of the topographic map look |
| `src/lib/CarteCol.svelte` | The reveal card: photo, story, anecdote, easter egg |
| `src/lib/Recherche.svelte` | Search field with suggestions (accessible combobox) |
| `src/lib/jeu.ts` | Client logic: search, sharing, stats in localStorage (tested) |
| `src/lib/server/` | Server-only code: pass data, pass of the day, hints (tested). The full data must never be sent to the client. |
| `static/` | Web logo, favicons, contour-line background |
| `docs/marque/` | Original logo |
| `pipeline/` | Data generation: Wikipedia → BRouter → IGN |
| `data/cols.json` | Generated data, versioned (read by the app at build time) |
| `data/calendrier.json` | Generated and frozen calendar: which pass falls on which day |
| `data/recits.json`, `data/clins-doeil.json` | "Le rétro-pédalage" and "Radio-Tour" for each pass, plus easter eggs: hand-written by the creator |
| `data/photos.json` | Hand-picked photos; `data/photos-candidats.json`: generated candidates, see `/labo/photos` |
| `docs/IDEES.md` | Roadmap and decisions (in French) |
| `docs/CONCURRENCE.md` | Competitor review and data sources (in French) |
| `CLAUDE.md` | Working rules for the project (in French) |

## How the data is built

The pipeline in `pipeline/` turns public data into elevation profiles:

1. **Selection**: the French Wikipedia lists "Liste des ascensions du Tour de France dans les Alpes / Pyrénées / …", sorted by number of Tour passages since 1980, with a quota per mountain range.
2. **Side of the climb**: the `{{Infobox Col}}` template of each pass (start town, length, gradients). By default, the side with the largest elevation gain.
3. **Route**: [BRouter](https://brouter.de) from the start town to the summit, keeping the last N km.
4. **Elevation**: [IGN Géoplateforme altimetry API](https://www.data.gouv.fr/dataservices/api-geoplateforme-calcul-altimetrique) (RGE ALTI), one point every 100 m. Outlier points (tunnels, bridges, where the terrain model gives the relief rather than the road) are replaced by linear interpolation.
5. **Cross-check**: gaps with Wikipedia on average gradient, maximum gradient and summit altitude. Gaps above the tolerance are flagged for manual review.
6. **Calendar**: `pipeline/calendrier.py` extends the frozen calendar with the passes not yet scheduled. Already scheduled days never change, and the script aborts if a scheduled pass disappears from `cols.json`.

Public APIs are treated politely: requests are made in series, responses are cached on disk (`pipeline/.cache/`), and calls are retried on 429 and 5xx errors.

Manual curation (forced or excluded passes, imposed side, routing by OSM ways, corrections) lives in constants at the top of `pipeline/build_cols.py`.

Tests: `cd pipeline && python -m pytest` covers the Wikipedia parsing, resampling and gradient stats, outlier correction, difficulty and zone, photo scoring and the frozen calendar. `npm test` runs the Vitest suites for the client and server logic.

## Credits and data licences

- © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL (via BRouter and Overpass)
- Elevation: © IGN, Géoplateforme
- Pass lists and pages: Wikipedia, CC BY-SA 4.0
- Photos: Wikimedia Commons, with author and licence shown on each card
- Popularity: Wikimedia Pageviews API

These credits must appear on the public site (the "à propos" page).

## Licence

Source code published for reading and reference. All rights reserved: please open an issue to discuss any reuse. The hand-written texts in `data/recits.json` and `data/clins-doeil.json` are the creator's own. Third-party data keep their original licences (see Credits).
