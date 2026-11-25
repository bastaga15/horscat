"""Construit data/cols.json : sélection des cols (Wikipédia), tracé (BRouter), altitudes (IGN).

Usage : python build_cols.py
Les réponses Wikipédia / BRouter / IGN sont mises en cache dans pipeline/.cache/.
"""
import json, math, re, sys, time, unicodedata
from datetime import date, timedelta
from urllib.parse import quote
from pathlib import Path
import requests
import calendrier
import photos
import wiki

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "cols.json"
PHOTOS_CHOISIES = ROOT / "data" / "photos.json"            # écrit à la main : { "<id>": "<nom du fichier Commons>" }
PHOTOS_CANDIDATES = ROOT / "data" / "photos-candidats.json"  # généré
CACHE = Path(__file__).parent / ".cache"
UA = wiki.UA
STEP = 100  # m entre deux points du profil

# --- Curation manuelle -------------------------------------------------------
# ~100 cols : un col par jour pendant ~14 semaines sans répétition (11/2026)
QUOTAS = {"Alpes": 42, "Pyrénées": 26, "Massif central": 14, "Vosges": 10, "Jura": 8}
FORCER = {"Mont Ventoux", "Puy de Dôme", "Pas de Peyrol", "col d'Izoard", "col de Vars"}  # noms (colonne « Ascension » des listes) ajoutés d'office
EXCLURE = {                         # noms à écarter (relecture /labo, 11/2026)
    "Port d'Envalira", "col des Mosses", "Port del Cantó",  # hors de France : pas d'altimétrie IGN
    "côte de Laffrey",   # sommet IGN à 797 m contre 910 m sur Wikipédia : à vérifier à la main avant de le reprendre
    "col de Murs",       # 2,2 % mesurés contre 6,6 % annoncés depuis Murs : données incohérentes
    "col de Cou", "col de Cabre",  # moins de 5 % de moyenne mesurés : profil peu reconnaissable
    "col du Rousset",    # versant de Saint-Agnan par le tunnel : le MNT donne la montagne au-dessus
    "Col d'Ichère",      # 1,5 km plat après le sommet : position du col douteuse
    "Col de Menté-Le Mourtis",  # même page et mêmes coordonnées que « Col de Menté » : doublon de la liste Wikipédia
    "col du Grand Saint-Bernard",  # versants suisse et italien seulement
    "col du Petit Saint-Bernard",  # versant français (Séez) à 4,6 % sur 28 km : peu reconnaissable ; l'italien sort faux
}
VERSANT = {                         # nom -> ville de départ imposée (sinon : versant au plus fort D+)
    "Mont Ventoux": "Bédoin",
    "col de la Croix-de-Fer": "Le Bourg",  # gorges de l'Arvan (St-Jean-de-M.) : tunnels, MNT inexploitable
    "Pas de Peyrol": "Dienne",
    "col du Mont-Cenis": "Lanslebourg",  # le versant de Suse est en Italie : pas d'altimétrie IGN
    "col de la Ramaz": "Mieussy",        # depuis Taninges, le tracé passe par Praz de Lys puis redescend
    "Pas de Morgins": "La Chapelle",     # versant français ; celui de Monthey (Suisse) sort avec des pics
}
VERSANT_MANUEL = {                  # cols sans versant exploitable sur Wikipédia
    # Route à péage fermée au public (access=no) : BRouter la refuse et passe par le sentier des Muletiers.
    # On enchaîne donc les voies OSM de la route, de La Font de l'Arbre au sommet. km=None : tout le tracé.
    "Puy de Dôme": {"depart": "Orcines", "km": None, "pente_moy": None, "pente_max": None,
                    "osm_ways": [302749564, 1204679025, 1204679026, 256294430, 226352324, 1185916632, 302428400]},
}
ZONE_FORCEE = {                     # cols à cheval sur deux zones : on suit le versant choisi
    "col du Galibier": "Alpes du Nord",  # versant de Valloire (Savoie)
}
DIFFICULTE_FORCEE = {               # 1 facile, 2 moyen, 3 expert
    "Mont Ventoux": 1,  # sa page « Cyclisme au mont Ventoux » est moins vue que la montagne elle-même
}
CORRECTIONS = {                     # chiffres Wikipédia faux, remplacés par des valeurs relevées à la main (Climbfinder, 11/2026)
    "col des Saisies": {"km": 14.6, "pente_moy": 5.5},
    "col du Berthiand": {"km": 6.4, "pente_moy": 7.7},
    "Planche des Belles Filles": {"altitude": 1148},  # arrivée « Super Planche »
}
# Cols hors des listes du Tour (clins d'œil du créateur, 11/2026) : ajoutés à la fin, difficulté imposée, jamais comptés dans la notoriété des autres.
# `alti_brouter` : pas d'altimétrie IGN hors de France, on prend l'altitude du tracé BRouter (SRTM), plus lisse mais suffisante.
COLS_MANUELS = {
    "col de la Gineste": {"page": "Col de la Gineste", "massif": "Alpes", "departement": "Bouches-du-Rhône", "difficulte": 3,
                          "versant": {"depart": "Marseille", "km": 5.0, "pente_moy": 4.5, "pente_max": 6.0}},  # chiffres Wikipédia
    "Montagne de Lure": {"page": "Montagne de Lure", "massif": "Alpes", "departement": "Alpes-de-Haute-Provence", "difficulte": 3,
                         "versant": {"depart": "Saint-Étienne-les-Orgues", "km": None, "pente_moy": None, "pente_max": None}},  # versant sud, tout le tracé
    # 2026-11-25 : Stelvio retiré pour le moment, à la demande du créateur (hors de France, change la physionomie du jeu). Pour le remettre, décommenter :
    # "col du Stelvio": {"page": "Col du Stelvio", "massif": "Alpes", "departement": "Lombardie", "difficulte": 1,
    #                    "versant": {"depart": "Prato allo Stelvio", "km": 24.3, "pente_moy": 7.4, "pente_max": 14.0, "alti_brouter": True}},
}
NON_FRANCE = {"Andorre", "Catalogne", "Aragon", "Navarre", "Vaud", "Valais", "Fribourg", "Lombardie"}  # territoire de la liste Wikipédia : le jeu ne porte que sur des cols français (Piémont et Italie restent : cols frontières comme Agnel)
PENTE_MIN = 5.0                     # % moyen minimum pour qu'un profil soit reconnaissable
TOLERANCE = 0.10                    # écart max avec Wikipédia avant signalement


# --- Géo ---------------------------------------------------------------------
def hav(a, b):
    """Distance en m entre deux (lon, lat)."""
    lo1, la1, lo2, la2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def _cached_json(key, fetch):
    f = CACHE / (re.sub(r"[^\w-]", "_", key) + ".json")
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    data = fetch()
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(data), encoding="utf-8")
    return data


def brouter(start, end, avec_alt=False):
    """Tracé vélo (lon, lat) de start à end ; avec `avec_alt`, (lon, lat, altitude SRTM)."""
    def fetch():
        r = requests.get("https://brouter.de/brouter", headers=UA, timeout=60, params={
            "lonlats": f"{start[0]:.5f},{start[1]:.5f}|{end[0]:.5f},{end[1]:.5f}",
            "profile": "fastbike", "alternativeidx": 0, "format": "geojson"})
        r.raise_for_status()
        return [c if avec_alt else c[:2] for c in r.json()["features"][0]["geometry"]["coordinates"]]
    return _cached_json(f"brouter/{'alt_' if avec_alt else ''}{start[0]:.4f}_{start[1]:.4f}_{end[0]:.4f}_{end[1]:.4f}", fetch)


def osm_ways(ids):
    """Géométrie de voies OSM enchaînées dans l'ordre donné, chacune retournée si besoin."""
    def fetch():
        q = f"[out:json][timeout:60];way(id:{','.join(map(str, ids))});out geom;"
        for attempt in range(4):  # Overpass renvoie souvent 429/502/504 quand il est chargé
            r = requests.post("https://overpass-api.de/api/interpreter", data={"data": q}, headers=UA, timeout=90)
            if r.status_code not in (429, 502, 503, 504):
                break
            time.sleep(5 * (attempt + 1))
        r.raise_for_status()
        return {str(w["id"]): [[p["lon"], p["lat"]] for p in w["geometry"]] for w in r.json()["elements"]}
    return chain([_cached_json("osm/" + "_".join(map(str, ids)), fetch)[str(i)] for i in ids])


def chain(segments):
    """Enchaîne des polylignes ; chacune est retournée pour que ses extrémités se touchent."""
    line = list(segments[0])
    if len(segments) > 1:
        nxt = segments[1]
        if min(hav(line[0], nxt[0]), hav(line[0], nxt[-1])) < min(hav(line[-1], nxt[0]), hav(line[-1], nxt[-1])):
            line.reverse()  # la 1re voie est orientée par la 2e
    for g in segments[1:]:
        line += (g[::-1] if hav(line[-1], g[-1]) < hav(line[-1], g[0]) else g)[1:]
    return line


def resample(line, step=STEP):
    """Points tous les `step` m le long de la polyligne (premier et dernier inclus)."""
    out, acc, nxt = [line[0]], 0.0, step
    for a, b in zip(line, line[1:]):
        d = hav(a, b)
        while d > 0 and acc + d >= nxt:
            t = (nxt - acc) / d
            out.append([x + t * (y - x) for x, y in zip(a, b)])  # lon, lat (et altitude si présente)
            nxt += step
        acc += d
    if hav(out[-1], line[-1]) > 1:
        out.append(line[-1])
    return out


def ign(points):
    """Altitudes IGN (RGE ALTI) des points (lon, lat)."""
    key = f"ign/{len(points)}_{points[0][0]:.5f}_{points[0][1]:.5f}_{points[-1][0]:.5f}_{points[-1][1]:.5f}"
    def fetch():
        r = requests.post("https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json",
            headers=UA, timeout=60, json={
                "lon": "|".join(f"{p[0]:.6f}" for p in points),
                "lat": "|".join(f"{p[1]:.6f}" for p in points),
                "resource": "ign_rge_alti_wld", "zonly": "true", "delimiter": "|"})  # zonly : chaîne, pas booléen
        r.raise_for_status()
        return r.json()["elevations"]
    return _cached_json(key, fetch)


def despike(z, step=STEP, max_pente=0.20):
    """Remplace les points à pente impossible (tunnels, ponts : le MNT donne le relief, pas la route)
    par une interpolation linéaire. Renvoie (profil corrigé, nb de points corrigés)."""
    good = [0]
    for i in range(1, len(z)):
        if abs(z[i] - z[good[-1]]) <= max_pente * step * (i - good[-1]):
            good.append(i)
    if good[-1] != len(z) - 1:
        good.append(len(z) - 1)  # le sommet fait foi
    out = list(z)
    for a, b in zip(good, good[1:]):
        for i in range(a + 1, b):
            out[i] = z[a] + (z[b] - z[a]) * (i - a) / (b - a)
    return out, len(z) - len(good)


def du_pied_au_sommet(z):
    """Le pied est le point le plus bas, le sommet le plus haut : on coupe la descente qui précède parfois le pied
    (Larrau, au-dessus de la rivière, pour le col Bagargui) et le replat qui suit le col quand le tracé le dépasse.
    Cherchés dans la 1re et la 2e moitié seulement : les replats en pleine montée restent."""
    i = min(range(len(z) // 2 + 1), key=lambda k: z[k])
    j = max(range(len(z) // 2, len(z)), key=lambda k: (z[k], -k))  # le 1er point le plus haut
    return z[i:j + 1]


def stats(z, step=STEP):
    km = (len(z) - 1) * step / 1000
    w = int(1000 / step)  # fenêtre de 1 km
    return {
        "km": round(km, 1),
        "d_plus": round(sum(max(0, b - a) for a, b in zip(z, z[1:]))),
        "pente_moy": round((z[-1] - z[0]) / (km * 10), 1),
        "pente_max_km": round(max((z[i + w] - z[i]) / 10 for i in range(len(z) - w)), 1) if len(z) > w else None,
    }


# --- Sélection ----------------------------------------------------------------
def choisir_versant(nom, versants):
    ok = [v for v in versants if (v["pente_moy"] or 0) >= PENTE_MIN]
    if nom in VERSANT_MANUEL:
        return dict(VERSANT_MANUEL[nom])
    if nom in VERSANT:
        return next((v for v in versants if v["depart"].startswith(VERSANT[nom])), None)
    return max(ok, key=lambda v: v["km"] * v["pente_moy"], default=None)


def candidats(complet):
    """Ascensions exploitables, des plus courues depuis 1980 aux moins courues.
    `complet(massif)` -> True si le quota du massif est atteint (on saute alors sans requête)."""
    climbs = wiki.ranked_climbs()
    for c in climbs:
        c["recent"] = sum(y >= 1980 for y in c["annees"])
    climbs.sort(key=lambda c: (c["nom"] not in FORCER, -c["recent"], -c["total"]))
    for c in climbs:
        if c["nom"] in EXCLURE or c.get("departement") in NON_FRANCE or (c["nom"] not in FORCER and complet(c["massif"])):
            continue
        titre, texte = wiki.wikitext(c["page"])
        ib = wiki.parse_infobox(texte) if texte else None
        v = choisir_versant(c["nom"], ib["versants"]) if ib else None
        if v:
            corr = CORRECTIONS.get(c["nom"], {})
            v = {**v, **{k: x for k, x in corr.items() if k in v}}
            if "altitude" in corr:
                ib = {**ib, "altitude": corr["altitude"]}
            yield {**c, "titre": titre, "infobox": ib, "versant": v}


def manuels():
    """Les cols de COLS_MANUELS, au même format que `candidats` (pas de passage au Tour : total 0)."""
    for nom, m in COLS_MANUELS.items():
        titre, texte = wiki.wikitext(m["page"])
        ib = wiki.parse_infobox(texte)
        yield {"nom": nom, "page": m["page"], "titre": titre, "massif": m["massif"], "departement": m["departement"],
               "categories": "HC" if nom == "col du Stelvio" else "", "total": 0, "annees": [],
               "infobox": ib, "versant": m["versant"], "difficulte": m["difficulte"]}


# Les Alpes en deux zones : « Alpes » seul rangeait le Ventoux avec les géants savoyards, et une zone
# « Autres » trahirait les cols isolés. Le sud correspond à la région Provence-Alpes-Côte d'Azur (+ Drôme).
ALPES_SUD = {"Hautes-Alpes", "Alpes-de-Haute-Provence", "Alpes-Maritimes", "Vaucluse", "Drôme", "Var", "Bouches-du-Rhône", "Piémont", "Italie"}


def zone(c):
    if c.get("nom") in ZONE_FORCEE:
        return ZONE_FORCEE[c["nom"]]
    if c["massif"] != "Alpes":
        return c["massif"]
    return "Alpes du Sud et Provence" if c.get("departement") in ALPES_SUD else "Alpes du Nord"


def get_poli(url, params=None):
    """GET avec pause et nouvelles tentatives sur 429/5xx (APIs Wikimedia)."""
    for attempt in range(5):
        r = requests.get(url, params=params, headers=UA, timeout=30)
        if r.status_code not in (429, 502, 503, 504):
            break
        time.sleep(int(r.headers.get("Retry-After", 0) or 0) or 2 ** (attempt + 1))
    time.sleep(0.3)
    return r


def vues_wikipedia(titre):
    """Vues de la page Wikipédia FR sur les 12 derniers mois complets (API Pageviews de Wikimedia)."""
    fin = date.today().replace(day=1) - timedelta(days=1)  # dernier jour du mois précédent
    debut = date(fin.year, 1, 1) if fin.month == 12 else date(fin.year - 1, fin.month + 1, 1)
    t = quote(titre.replace(" ", "_"), safe="")

    def fetch():
        r = get_poli(f"https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/fr.wikipedia/all-access/user/{t}/monthly/{debut:%Y%m%d}00/{fin:%Y%m%d}00")
        if r.status_code == 404:  # page sans statistiques
            return 0
        r.raise_for_status()
        return sum(i["views"] for i in r.json()["items"])
    return _cached_json(f"vues/{t}_{fin:%Y%m}", fetch)


def photo_commons(fichier):
    """Vignette 1000 px + crédits d'une image de Wikimedia Commons (licence libre : crédit obligatoire)."""
    if not fichier:
        return None

    def fetch():
        r = get_poli("https://commons.wikimedia.org/w/api.php", params={
            "action": "query", "titles": f"File:{fichier}", "prop": "imageinfo", "iiprop": "url|extmetadata",
            "iiurlwidth": 1000, "format": "json", "formatversion": 2})
        r.raise_for_status()
        page = r.json()["query"]["pages"][0]
        if "imageinfo" not in page:
            return None
        info = page["imageinfo"][0]
        meta = {k: re.sub(r"<[^>]+>", "", str(v.get("value", ""))).strip() for k, v in info.get("extmetadata", {}).items()}
        return {
            "url": info["thumburl"],
            "page": info["descriptionurl"],
            "auteur": meta.get("Artist") or "Auteur inconnu",
            "licence": meta.get("LicenseShortName") or "",
        }
    return _cached_json(f"commons/{fichier}", fetch)


def noter_difficulte(cols):
    """Notoriété 0-100 = moyenne des rangs (passages au Tour depuis 1980, vues Wikipédia), puis 3 niveaux par tiers :
    1 facile (les plus connus), 2 moyen, 3 expert."""
    n = len(cols)
    rang = lambda cle: {c["id"]: i / max(n - 1, 1) for i, c in enumerate(sorted(cols, key=cle))}
    r_tour = rang(lambda c: sum(a >= 1980 for a in c["annees_tour"]))
    r_vues = rang(lambda c: c["vues_wiki_12m"])
    for c in cols:
        c["notoriete"] = round(50 * (r_tour[c["id"]] + r_vues[c["id"]]))
    for i, c in enumerate(sorted(cols, key=lambda c: -c["notoriete"])):
        c["difficulte"] = DIFFICULTE_FORCEE.get(c.get("nom"), 1 + (3 * i) // n)


ORDRE_CAT = ["HC", "1", "2", "3", "4"]


def categories(brut):
    """« HC, {{1er}} / 2{{e}} » -> ["HC", "1", "2"] (sans doublon, de la plus dure à la plus facile)."""
    vues = set(re.findall(r"HC|[1-4]", re.sub(r"\{\{(\d?)(?:er|e)\}\}", r"\1", brut)))
    return [k for k in ORDRE_CAT if k in vues] or ["?"]


def construire(c):
    ib, v = c["infobox"], c["versant"]
    sommet = (ib["lon"], ib["lat"])
    depart = wiki.coords(v["depart"])
    if not depart:
        return None, f"pas de coordonnées pour {v['depart']}"
    if v.get("osm_ways"):
        route = osm_ways(v["osm_ways"])
        route = chain([brouter(depart, route[0]), route])
    else:
        route = brouter(depart, sommet, v.get("alti_brouter", False))
    line = resample(route, 10)
    # garder les N derniers km (N = longueur de référence) : la ville de départ est souvent avant le pied
    n = int(v["km"] * 1000 / 10) if v["km"] else len(line) - 1
    if len(line) - 1 < n * (1 - TOLERANCE):
        return None, f"tracé trop court ({(len(line) - 1) / 100:.1f} km < {v['km']} km)"
    pts = resample(line[-n - 1:])
    brut = [p[2] for p in pts] if v.get("alti_brouter") else ign(pts)
    if min(brut) < -1000:  # -99999 : point sans altimétrie IGN, donc hors de France
        return None, "hors de France : pas d'altimétrie IGN"
    z, corriges = despike([round(e, 1) for e in brut])
    z = du_pied_au_sommet(z)
    s = stats(z)
    alertes = []
    if corriges > len(z) * 0.05:
        alertes.append(f"{corriges} points d'altitude corrigés (tunnels ?)")
    if v["pente_moy"] and abs(s["pente_moy"] - v["pente_moy"]) > v["pente_moy"] * TOLERANCE:
        alertes.append(f"pente moy {s['pente_moy']}% vs wiki {v['pente_moy']}%")
    if v["pente_max"] and s["pente_max_km"] and s["pente_max_km"] > v["pente_max"] + 3:
        alertes.append(f"pente max 1 km {s['pente_max_km']}% vs wiki {v['pente_max']}% (tunnel / mauvaise route ?)")
    if ib["altitude"] and abs(z[-1] - ib["altitude"]) > 60:
        alertes.append(f"sommet {z[-1]:.0f} m vs wiki {ib['altitude']:.0f} m")
    nom = c["nom"][0].upper() + c["nom"][1:]  # nom d'usage (« Mont Ventoux », pas « Cyclisme au mont Ventoux »)
    ascii_nom = unicodedata.normalize("NFKD", nom).encode("ascii", "ignore").decode()
    col = {
        "id": re.sub(r"[^a-z0-9]+", "-", ascii_nom.lower()).strip("-"),
        "nom": nom,
        "massif": zone(c),
        "altitude": ib["altitude"] or round(z[-1]),
        "lat": round(ib["lat"], 5), "lon": round(ib["lon"], 5),
        "categories": categories(c["categories"]),  # toutes celles connues au Tour, de la plus dure à la plus facile
        "categorie": categories(c["categories"])[0],
        "passages_tour": c["total"],
        "annees_tour": c["annees"],
        "versant": {"depart": v["depart"], **s, "pente_max_wiki": v["pente_max"]},
        "profil": [round(e) for e in z],  # altitude tous les STEP m
        "source": f"https://fr.wikipedia.org/wiki/{c['titre'].replace(' ', '_')}",
        "vues_wiki_12m": vues_wikipedia(c["titre"]),
        "photo": photo_commons(ib.get("image")),
    }
    return col, "; ".join(alertes) or None


def choisir_photos(cols):
    """Photo de chaque col : choix manuel (data/photos.json) > meilleure note sur Commons > image de l'infobox.
    Les candidates sont écrites dans data/photos-candidats.json pour la page /labo/photos."""
    choix = json.loads(PHOTOS_CHOISIES.read_text(encoding="utf-8")) if PHOTOS_CHOISIES.exists() else {}
    tout = {}
    for col in cols:
        titre = col["source"].split("/wiki/")[1].replace("_", " ")
        cands = photos.candidates(get_poli, _cached_json, titre, col["nom"])
        tout[col["id"]] = cands
        voulu = choix.get(col["id"])
        if voulu:
            elue = next((p for p in cands if p["fichier"] == voulu), None)
            if not elue:  # fichier choisi hors des candidates : on va chercher ses infos directement
                i = photos.infos(get_poli, _cached_json, [f"File:{voulu}"]).get(f"File:{voulu}")
                elue = {"fichier": voulu, **i} if i else None
            if not elue:
                print(f"!! photo choisie introuvable pour {col['id']} : {voulu}")
        else:
            elue = cands[0] if cands else None
        if elue:
            col["photo"] = {k: elue[k] for k in ("url", "page", "auteur", "licence")}
    PHOTOS_CANDIDATES.write_text(json.dumps(tout, ensure_ascii=False, indent=1), encoding="utf-8")


def main():
    cols, probs = [], []
    compte = {m: 0 for m in QUOTAS}
    for c in candidats(lambda m: compte[m] >= QUOTAS[m]):
        try:
            col, alerte = construire(c)
        except requests.RequestException as e:
            col, alerte = None, f"erreur réseau : {e}"
        etat = "OK " if col and not alerte else ("!! " if col else "XX ")
        print(f"{etat}{c['massif']:<15} {c['titre']:<35} {alerte or ''}")
        if col:
            cols.append(col)
            if c["nom"] not in FORCER:
                compte[c["massif"]] += 1
            if alerte:
                probs.append((col["nom"], alerte))
    noter_difficulte(cols)  # avant les cols manuels : leur ajout ne doit pas déplacer les autres d'un niveau
    for c in manuels():
        try:
            col, alerte = construire(c)
        except requests.RequestException as e:
            col, alerte = None, f"erreur réseau : {e}"
        print(f"{'OK ' if col and not alerte else '!! '}manuel {c['titre']:<28} {alerte or ''}")
        if col:
            cols.append({**col, "notoriete": 0, "difficulte": c["difficulte"]})
    choisir_photos(cols)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(cols, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{len(cols)} cols -> {OUT}  ({len(probs)} à vérifier)")
    calendrier.ecrire(cols)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
