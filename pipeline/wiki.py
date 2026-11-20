"""Lecture de Wikipédia FR : listes d'ascensions du Tour et infobox des cols."""
import json, re, time
from pathlib import Path
import requests

UA = {"User-Agent": "HorsCat/0.1 (prototype)"}
CACHE = Path(__file__).parent / ".cache" / "wiki"
API = "https://fr.wikipedia.org/w/api.php"

MASSIFS = {
    "Alpes": "Liste des ascensions du Tour de France dans les Alpes",
    "Pyrénées": "Liste des ascensions du Tour de France dans les Pyrénées",
    "Massif central": "Liste des ascensions du Tour de France dans le Massif central",
    "Vosges": "Liste des ascensions du Tour de France dans le massif des Vosges",
    "Jura": "Liste des ascensions du Tour de France dans le massif du Jura",
}


def _get(params, key):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / (re.sub(r"[^\w-]", "_", key) + ".json")
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    for attempt in range(5):
        r = requests.get(API, params={**params, "format": "json", "formatversion": 2}, headers=UA, timeout=30)
        if r.status_code != 429:
            break
        time.sleep(int(r.headers.get("Retry-After", 0)) or 2 ** (attempt + 1))
    r.raise_for_status()
    time.sleep(0.5)  # politesse envers l'API Wikipédia (requêtes en série)
    data = r.json()
    f.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def wikitext(title):
    """Wikitext d'une page (redirections suivies). Renvoie (titre_final, texte) ou (None, None)."""
    d = _get({"action": "parse", "page": title, "prop": "wikitext", "redirects": 1}, "p_" + title)
    if "error" in d:
        return None, None
    return d["parse"]["title"], d["parse"]["wikitext"]


def coords(title):
    """Coordonnées (lon, lat) d'une page, ex. une commune de départ."""
    d = _get({"action": "query", "prop": "coordinates", "titles": title, "redirects": 1}, "c_" + title)
    page = d["query"]["pages"][0]
    c = page.get("coordinates")
    return (c[0]["lon"], c[0]["lat"]) if c else None


LINK = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")


def parse_list_rows(text):
    """Lignes d'un tableau d'ascensions -> [{page, nom, categories, total}]."""
    rows = []
    for raw in text.split("\n|-"):
        cells = [c.strip() for c in raw.strip().lstrip("|").split("||")]
        total = re.match(r"\d+", cells[-1].split("\n")[0])
        # 6 ou 7 colonnes selon la page (colonne « massif » optionnelle) : on indexe depuis la fin
        if len(cells) < 6 or not total:
            continue
        m = LINK.search(cells[0])
        if not m:
            continue
        # années de passage, ex. "[[...|1979]] (x2)" compte double
        years = []
        for y, n in re.findall(r"\|((?:18|19|20)\d\d)\]\](?:\s*\(x(\d)\))?", cells[-2]):
            years += [int(y)] * int(n or 1)
        dep = LINK.search(cells[1])  # 1er département cité, ex. « [[Isère (département)|Isère]] »
        rows.append({
            "page": m.group(1).strip(),
            "nom": (m.group(2) or m.group(1)).strip(),
            "departement": re.sub(r" \(département\)$", "", (dep.group(2) or dep.group(1)).strip()) if dep else None,
            "categories": cells[-4],
            "total": int(total.group()),
            "annees": years,
        })
    return rows


def ranked_climbs():
    """Toutes les ascensions du Tour, tous massifs, triées par nombre de passages."""
    out = []
    for massif, title in MASSIFS.items():
        _, text = wikitext(title)
        for r in parse_list_rows(text):
            out.append({**r, "massif": massif})
    return sorted(out, key=lambda r: -r["total"])


def _dms(v):
    """'42/54/30/N' -> 42.908 ; '0/08/42/W' -> -0.145 ; '45.09' -> 45.09."""
    parts = v.strip().split("/")
    if len(parts) == 1:
        return float(parts[0].replace(",", "."))
    hemi = parts[-1].upper() if parts[-1].isalpha() else ""
    nums = [float(p.replace(",", ".")) for p in parts if p and not p.isalpha()]
    val = sum(n / 60**i for i, n in enumerate(nums))
    return -val if hemi in ("S", "W", "O") else val


def _num(v):
    m = re.search(r"\d+(?:[.,]\d+)?", v or "")
    return float(m.group().replace(",", ".")) if m else None


def _clean_link(v):
    m = LINK.search(v or "")
    return m.group(1).strip() if m else (v or "").strip() or None


def parse_infobox(text):
    """Champs utiles de {{Infobox Col}} (ou infobox voisine) -> dict, ou None."""
    m = re.search(r"\{\{\s*Infobox[^|]*", text)
    if not m:
        return None
    fields = {}
    for line in text[m.end():].split("\n"):
        if line.startswith("}}"):
            break
        kv = re.match(r"\s*\|\s*([^=]+?)\s*=\s*(.*)", line)
        if kv:
            fields[kv.group(1)] = kv.group(2).strip()
    try:
        lat, lon = _dms(fields["latitude"]), _dms(fields["longitude"])
    except (KeyError, ValueError):
        return None
    versants = []
    for i in (1, 2, 3):
        km = _num(fields.get(f"kilométrage{i}"))
        ville = _clean_link(fields.get(f"ville{i}"))
        if km and ville:
            versants.append({
                "depart": ville,
                "km": km,
                "pente_moy": _num(fields.get(f"déclivité_moy{i}")),
                "pente_max": _num(fields.get(f"déclivité_max{i}")),
            })
    image = re.sub(r"^(Fichier|File|Image)\s*:", "", fields.get("image", "")).strip() or None
    return {"altitude": _num(fields.get("altitude")), "lat": lat, "lon": lon, "versants": versants, "image": image}
