"""Vérifie les textes de data/recits*.json : chaque fait doit être prouvé par Wikipédia.

Contrôles (tout écart est une erreur) :
  - chaque extrait est copié mot pour mot de la page Wikipédia du col, ou d'une page listée dans `pages_supplementaires` (espaces et apostrophes typographiques mis à part) ;
  - chaque nombre écrit en chiffres dans le texte figure dans ses extraits (un chiffre inventé ne passe pas).
Ce que le script ne peut pas juger : le sens. Un texte relu à l'œil reste nécessaire pour les phrases sans chiffre.

Usage (depuis pipeline/) :
  python verifier_recits.py <fichier.json> [<fichier.json> ...]   vérifie des fichiers de récits
  python verifier_recits.py --texte <id>                         affiche le texte brut de la page du col
  python verifier_recits.py --prefetch                           télécharge (en série, avec cache) les pages de tous les cols
"""
import json, re, sys, time
from pathlib import Path
from urllib.parse import unquote

import requests
import wiki

ROOT = Path(__file__).resolve().parent.parent
COLS = ROOT / "data" / "cols.json"
CACHE = Path(__file__).parent / ".cache"
LONGUEUR_MIN_EXTRAIT = 15
LONGUEURS_MAX = {"histoire": 560, "anecdote": 340}  # signalées, pas bloquantes : le texte doit tenir dans la carte


def normaliser(t: str) -> str:
    """Espaces insécables, apostrophes et tirets typographiques ramenés à leur forme simple, espaces regroupés."""
    t = re.sub(r"[    ]", " ", t)
    t = re.sub(r"[’‘`´]", "'", t)
    t = re.sub(r"[–—‑]", "-", t)
    return re.sub(r"\s+", " ", t).strip()


def nombres(t: str) -> set[str]:
    """Nombres écrits en chiffres, séparateurs retirés : « 2 108 » et « 2108 » donnent 2108 ; « 5,5 » donne 55."""
    return set(re.findall(r"\d+", re.sub(r"(?<=\d)[ .,](?=\d)", "", normaliser(t))))


def titre_page(col: dict) -> str:
    return unquote(col["source"].split("/wiki/")[1]).replace("_", " ")


def page_texte(titre: str) -> str:
    """Texte brut de la page Wikipédia FR (API publique, requêtes en série, cache disque)."""
    f = CACHE / ("texte_" + re.sub(r"[^\w-]", "_", titre) + ".txt")
    if f.exists():
        return f.read_text(encoding="utf-8")
    for tentative in range(5):
        r = requests.get("https://fr.wikipedia.org/w/api.php", headers=wiki.UA, timeout=30, params={
            "action": "query", "prop": "extracts", "explaintext": 1, "redirects": 1, "titles": titre,
            "format": "json", "formatversion": 2})
        if r.status_code not in (429, 502, 503, 504):
            break
        time.sleep(int(r.headers.get("Retry-After", 0) or 0) or 2 ** (tentative + 1))
    r.raise_for_status()
    texte = r.json()["query"]["pages"][0].get("extract", "")
    CACHE.mkdir(exist_ok=True)
    f.write_text(texte, encoding="utf-8")
    time.sleep(0.5)
    return texte


def verifier_bloc(nom: str, bloc: dict, page: str) -> list[str]:
    """Erreurs d'un bloc « histoire » ou « anecdote » d'un col."""
    texte, extraits = bloc.get(nom), bloc.get(f"{nom}_extraits")
    if not texte:
        return []
    erreurs = []
    if not isinstance(extraits, list) or not extraits or not all(isinstance(e, str) for e in extraits):
        return [f"{nom} : aucun extrait de preuve"]
    page_n = normaliser(page)
    for e in extraits:
        if len(normaliser(e)) < LONGUEUR_MIN_EXTRAIT:
            erreurs.append(f"{nom} : extrait trop court pour prouver quoi que ce soit : « {e} »")
        elif normaliser(e) not in page_n:
            erreurs.append(f"{nom} : extrait absent de la page (pas mot pour mot) : « {e[:90]}… »")
    inventes = nombres(texte) - nombres(" ".join(extraits))
    if inventes:
        erreurs.append(f"{nom} : nombres absents des extraits : {sorted(inventes)}")
    if re.search(r"[—–]| -- ", texte):
        erreurs.append(f"{nom} : tiret cadratin interdit dans les textes")
    if len(texte) > LONGUEURS_MAX[nom]:
        erreurs.append(f"{nom} : {len(texte)} caractères, trop long pour la carte (max {LONGUEURS_MAX[nom]})")
    return erreurs


def verifier_fichier(chemin: Path, cols: dict) -> int:
    recits = json.loads(chemin.read_text(encoding="utf-8"))
    total = 0
    for id_, bloc in recits.items():
        if id_ not in cols:
            print(f"XX {id_} : col inconnu")
            total += 1
            continue
        if not bloc.get("histoire") and not bloc.get("anecdote"):
            print(f"XX {id_} : ni histoire ni anecdote")
            total += 1
            continue
        # `pages_supplementaires` : autres pages Wikipédia FR qui prouvent le texte (ex. « 11e étape du Tour de France 2022 »)
        page = " ".join([page_texte(titre_page(cols[id_])), *(page_texte(t) for t in bloc.get("pages_supplementaires", []))])
        erreurs = [e for nom in ("histoire", "anecdote") for e in verifier_bloc(nom, bloc, page)]
        print(("OK " if not erreurs else "XX ") + id_)
        for e in erreurs:
            print("     ", e)
        total += len(erreurs)
    print(f"\n{chemin.name} : {len(recits)} cols, {total} erreur(s)")
    return total


def main(argv: list[str]) -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    cols = {c["id"]: c for c in json.loads(COLS.read_text(encoding="utf-8"))}
    if argv[:1] == ["--texte"]:
        print(page_texte(titre_page(cols[argv[1]])))
        return 0
    if argv[:1] == ["--prefetch"]:
        for i, c in enumerate(cols.values(), 1):
            print(f"{i}/{len(cols)} {c['id']}", flush=True)
            page_texte(titre_page(c))
        return 0
    if not argv:
        print(__doc__)
        return 2
    return 1 if sum(verifier_fichier(Path(f), cols) for f in argv) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
