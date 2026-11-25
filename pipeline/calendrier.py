"""Calendrier figé : data/calendrier.json donne le col de chaque jour.

Les jours déjà programmés ne bougent jamais : ajouter ou reclasser des cols ne change pas les réponses passées.
Les cols pas encore programmés s'ajoutent à la suite, selon le niveau du jour de la semaine.
Lancé à la fin de build_cols.py ; peut aussi tourner seul : python calendrier.py
"""
import hashlib, json, sys
from datetime import date, timedelta
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "calendrier.json"
LANCEMENT = date(2026, 11, 25)  # lancement public. 2026-11-25 : décalé de 3 jours à la demande du créateur (une semaine d'archives ce soir), même ordre des cols
ARCHIVES = 7                    # étapes déjà jouables le jour du lancement
NIVEAU_DU_JOUR = [1, 1, 2, 2, 2, 3, 3]  # lundi -> dimanche : facile en début de semaine, expert le week-end

# Jours dont le col est choisi à la main : {numéro d'étape: id du col}. Le col imposé prend la place de celui qui y était (échange, rien n'est perdu).
# Ne toucher qu'aux étapes que personne n'a encore jouées : cela change la réponse du jour.
IMPOSES = {
    8: "mont-ventoux",  # 2026-11-21 : le créateur veut le Ventoux pour le jour où il envoie le jeu à ses amis (étape 8 = 22/11)
    18: "montagne-de-lure", 19: "col-de-la-gineste",  # 2026-11-22 : ses cols à lui, un samedi et un dimanche (experts). 2026-11-25 : 14/15 -> 18/19 après le décalage de 3 jours
    # 2026-11-25 : le Stelvio est retiré du jeu pour le moment (demande du créateur) ; le col de Lers a pris sa place.
    # Même jour : calendrier décalé de 3 jours (LANCEMENT) ; dès l'étape 12, les cols ont été réordonnés à l'intérieur de chaque semaine pour garder le rythme facile/expert
}


def melange(i):
    """Ordre stable mais sans logique visible (ni alphabétique, ni par massif)."""
    return hashlib.md5(f"{i}:horscat".encode()).hexdigest()


def etendre(cal, cols):
    """Garde les jours de `cal` et programme à la suite les cols pas encore vus.
    Si le niveau voulu est épuisé, prend le plus proche (à égalité, le plus facile)."""
    ids = {c["id"] for c in cols}
    disparus = [i for i in cal["jours"] if i not in ids]
    if disparus:
        raise SystemExit(f"cols programmés mais absents de cols.json (réponses passées cassées) : {disparus}")
    deja = set(cal["jours"])
    reste = {n: sorted((c["id"] for c in cols if c["difficulte"] == n and c["id"] not in deja), key=melange) for n in (1, 2, 3)}
    debut = date.fromisoformat(cal["premier_jour"])
    jours = list(cal["jours"])
    while any(reste.values()):
        voulu = NIVEAU_DU_JOUR[(debut + timedelta(len(jours))).weekday()]
        n = min((n for n in reste if reste[n]), key=lambda n: (abs(n - voulu), n))
        jours.append(reste[n].pop(0))
    return {**cal, "jours": jours}


def imposer(cal, imposes):
    """Place les cols imposés. S'il était déjà programmé ailleurs, les deux jours s'échangent ; sinon l'ancien col redevient à programmer."""
    jours = list(cal["jours"])
    for n, i in imposes.items():
        if n > len(jours):
            continue
        if i in jours:
            k = jours.index(i)
            jours[k], jours[n - 1] = jours[n - 1], jours[k]
        else:
            jours[n - 1] = i
    return {**cal, "jours": jours}


def ecrire(cols):
    premier = (LANCEMENT - timedelta(ARCHIVES)).isoformat()
    cal = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else None
    if not cal or cal["premier_jour"] != premier:
        if cal:
            print(f"!! date de lancement changée ({cal['premier_jour']} -> {premier}) : calendrier refait. À ne faire qu'avant le lancement.")
        cal = {"premier_jour": premier, "jours": []}
    cal = imposer(etendre(cal, cols), IMPOSES)
    OUT.write_text(json.dumps(cal, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    fin = date.fromisoformat(premier) + timedelta(len(cal["jours"]) - 1)
    print(f"calendrier : {len(cal['jours'])} étapes, du {premier} au {fin} -> {OUT}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ecrire(json.loads((OUT.parent / "cols.json").read_text(encoding="utf-8")))
