"""Choix des plus belles photos de chaque col sur Wikimedia Commons.

On parcourt la catégorie Commons du col (via Wikidata P373) et ses sous-catégories directes, puis on note
chaque image : labels de la communauté (Featured / Quality / Valued), résolution, format paysage ;
on écarte panneaux, cartes, profils, monuments. Le choix final peut être imposé à la main dans data/photos.json.
"""
import hashlib, re
import wiki

COMMONS = "https://commons.wikimedia.org/w/api.php"
EXCLUS = re.compile(
    r"panneau|sign|plaque|profil|profile|map|carte|plan\b|sch[eé]ma|st[eè]le|monument|bust|buste|logo|blason|"
    r"stamp|timbre|statue|sculpture|g[eé]ant|m[eé]daillon|portrait|ticket|diagram|elevation", re.I)


def _api(get, params):
    r = get(COMMONS, params={**params, "format": "json", "formatversion": 2})
    r.raise_for_status()
    return r.json()


def categorie_commons(get, cache, titre_page):
    """Nom de la catégorie Commons d'une page Wikipédia FR (propriété Wikidata P373), ou None."""
    def fetch():
        p = get(wiki.API, params={"action": "query", "prop": "pageprops", "titles": titre_page, "redirects": 1,
                                  "format": "json", "formatversion": 2}).json()["query"]["pages"][0]
        qid = p.get("pageprops", {}).get("wikibase_item")
        if not qid:
            return None
        e = get("https://www.wikidata.org/w/api.php", params={"action": "wbgetentities", "ids": qid, "props": "claims",
                                                               "format": "json"}).json()
        claims = e["entities"][qid]["claims"].get("P373")
        return claims[0]["mainsnak"]["datavalue"]["value"] if claims else None
    return cache(f"commons-cat/{titre_page}", fetch)


def fichiers(get, cache, categorie, profondeur=1, maxi=400):
    """Fichiers de la catégorie et de ses sous-catégories (profondeur 1 par défaut)."""
    def fetch():
        out, suite = {"fichiers": [], "sous": []}, {}
        while True:
            d = _api(get, {"action": "query", "list": "categorymembers", "cmtitle": f"Category:{categorie}",
                           "cmtype": "file|subcat", "cmlimit": 500, **suite})
            for m in d["query"]["categorymembers"]:
                (out["fichiers"] if m["ns"] == 6 else out["sous"]).append(m["title"])
            if "continue" not in d:
                return out
            suite = d["continue"]
    contenu = cache(f"commons-membres/{categorie}", fetch)
    res = list(contenu["fichiers"])
    if profondeur > 0:
        for sous in contenu["sous"]:
            res += fichiers(get, cache, sous.removeprefix("Category:"), profondeur - 1, maxi)
            if len(res) >= maxi:
                break
    return list(dict.fromkeys(res))[:maxi]


def infos(get, cache, titres):
    """Taille, URL, crédits et labels de qualité, par paquets de 25 fichiers."""
    out = {}
    for i in range(0, len(titres), 25):
        lot = titres[i:i + 25]
        cle = hashlib.sha1("|".join(lot).encode()).hexdigest()[:16]

        def fetch(lot=lot):
            d = _api(get, {"action": "query", "titles": "|".join(lot), "prop": "imageinfo",
                           "iiprop": "size|url|mime|extmetadata", "iiurlwidth": 1280,
                           "iiextmetadatafilter": "Assessments|LicenseShortName|Artist"})
            res = {}
            for p in d["query"]["pages"]:
                if "imageinfo" not in p:
                    continue
                ii = p["imageinfo"][0]
                meta = {k: re.sub(r"<[^>]+>", "", str(v.get("value", ""))).strip() for k, v in ii.get("extmetadata", {}).items()}
                res[p["title"]] = {
                    "largeur": ii["width"], "hauteur": ii["height"], "mime": ii.get("mime", ""),
                    "url": ii.get("thumburl") or ii["url"], "page": ii["descriptionurl"],
                    "auteur": meta.get("Artist") or "Auteur inconnu", "licence": meta.get("LicenseShortName") or "",
                    "labels": meta.get("Assessments", ""),
                }
            return res
        out.update(cache(f"commons-infos/{cle}", fetch))
    return out


COURSE = re.compile(r"stage|[eé]tape|tdf|tour de france|crit[eé]rium|race|course|peloton|maillot|f[eé]minin", re.I)
ANCIEN = re.compile(r"berliet|plm|fonds|ancely|archives?|carte postale|postcard|\b1[89]\d\d\b|lithograph|gravure", re.I)
BATI = re.compile(r"[eé]glise|church|chapelle|chapel|cimeti[eè]re|h[oô]tel|restaurant|refuge|gare|parking|station", re.I)


def _mots(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return {m for m in re.findall(r"[a-z]{4,}", s) if m not in {"col", "mont", "cote", "pass", "montee"}}


def note(titre, i, nom_col="", principale=False):
    """Plus c'est haut, plus la photo donne envie : labels, définition, format paysage, sujet."""
    if i["mime"] not in ("image/jpeg", "image/png", "image/webp"):
        return None
    ratio = i["largeur"] / max(i["hauteur"], 1)
    s = 0.0
    s += 15 if nom_col and _mots(nom_col) & _mots(titre) else 0  # le col est nommé dans le fichier
    s += 8 if principale else 0  # fichier de la catégorie du col elle-même, pas d'une sous-catégorie
    s -= 15 if COURSE.search(titre) else 0  # photo de course : souvent ailleurs, souvent des gens plus que le paysage
    s -= 40 if ANCIEN.search(titre) else 0
    s -= 20 if BATI.search(titre) else 0
    s -= 5 if "panoramio" in titre.lower() else 0
    s += 100 * ("featured" in i["labels"]) + 50 * ("quality" in i["labels"]) + 30 * ("valued" in i["labels"])
    s += min(i["largeur"] * i["hauteur"] / 1e6, 20)  # jusqu'à 20 Mpx
    s += 10 if 1.3 <= ratio <= 2.1 else (-30 if ratio > 2.6 else (-40 if ratio < 1 else 0))
    s -= 60 if EXCLUS.search(titre) else 0
    s -= 15 if i["mime"] == "image/png" else 0
    s -= 30 if i["largeur"] < 1200 else 0
    return round(s, 1)


def candidates(get, cache, titre_page, nom_col="", n=8):
    """Les n meilleures photos du col, de la plus belle à la moins belle."""
    cat = categorie_commons(get, cache, titre_page)
    if not cat:
        return []
    principales = set(fichiers(get, cache, cat, profondeur=0))
    inf = infos(get, cache, fichiers(get, cache, cat))
    notes = [(note(t, i, nom_col, t in principales), t, i) for t, i in inf.items()]
    garde = sorted((x for x in notes if x[0] is not None and x[0] > -20), key=lambda x: -x[0])[:n]
    return [{"fichier": t.removeprefix("File:"), "note": s, **{k: i[k] for k in ("url", "page", "auteur", "licence", "labels", "largeur", "hauteur")}}
            for s, t, i in garde]
