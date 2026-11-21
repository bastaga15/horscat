"""Tests hors-ligne des parsers et de la géométrie. Lancer : python -m pytest"""
import pytest
import wiki
from build_cols import categories, chain, du_pied_au_sommet, despike, hav, resample, stats


def test_categories():
    assert categories("HC, {{1er}}") == ["HC", "1"]
    assert categories("1{{e}} / 2{{e}} / 3{{e}}") == ["1", "2", "3"]
    assert categories("2{{e}}, 1, HC, 1") == ["HC", "1", "2"]
    assert categories("?{{e}}") == ["?"]


def test_chain_oriente_les_voies():
    a = [[0, 0], [0, 1]]
    b = [[0, 2], [0, 1]]          # à l'envers
    c = [[0, 2], [0, 3]]
    assert chain([a, b, c]) == [[0, 0], [0, 1], [0, 2], [0, 3]]
    assert chain([a[::-1], b, c]) == [[0, 0], [0, 1], [0, 2], [0, 3]]  # 1re voie retournée aussi


def test_list_rows_7_et_6_colonnes():
    alpes = """{| class="wikitable"
|-
| [[Montée de l'Alpe d'Huez|L'Alpe d'Huez]] || [[Isère]] || [[Grandes Rousses]] || HC, {{1er}} || {{unité|1860|m}} || [[Tour de France 1978|1978]], [[Tour de France 1979|1979]] (x2) || 3
|-"""
    jura = """{| class="wikitable"
|-
| [[col de la Biche]] || [[Ain (département)|Ain]] || HC / 1{{e}} || {{unité|1310|m}} || [[9e étape du Tour de France 2017|2017]], [[Tour de France 2020|2020]] || 2
|-
| Col sans lien || [[Ain]] || 2{{e}} || 800 || [[Tour de France 2001|2001]] || 1
|}"""
    a, = wiki.parse_list_rows(alpes)
    assert (a["page"], a["nom"], a["total"], a["annees"]) == ("Montée de l'Alpe d'Huez", "L'Alpe d'Huez", 3, [1978, 1979, 1979])
    assert a["categories"].startswith("HC")
    j = wiki.parse_list_rows(jura)
    assert [r["nom"] for r in j] == ["col de la Biche"]  # ligne sans lien ignorée
    assert j[0]["annees"] == [2017, 2020]


def test_dms():
    assert wiki._dms("42/54/30/N") == pytest.approx(42.9083, abs=1e-4)
    assert wiki._dms("0/08/42/W") == pytest.approx(-0.145, abs=1e-4)
    assert wiki._dms("45,09") == 45.09


def test_infobox_col():
    txt = """{{Infobox Col
| altitude= 2115
| latitude= 42/54/30/N
| longitude= 0/08/42/E
| ville1= [[Luz-Saint-Sauveur]]
| ville2= [[Sainte-Marie-de-Campan|Ste-Marie]]
| déclivité_moy1= 7,7
| déclivité_max1= 10,2
| kilométrage1= 18,3
| kilométrage2= 17,1
}}"""
    ib = wiki.parse_infobox(txt)
    assert ib["altitude"] == 2115 and ib["lon"] == pytest.approx(0.145, abs=1e-3)
    assert ib["versants"][0] == {"depart": "Luz-Saint-Sauveur", "km": 18.3, "pente_moy": 7.7, "pente_max": 10.2}
    assert ib["image"] is None
    assert ib["versants"][1]["depart"] == "Sainte-Marie-de-Campan" and ib["versants"][1]["pente_moy"] is None
    assert wiki.parse_infobox("pas d'infobox") is None


def test_resample_et_stats():
    line = [[6.0, 45.0], [6.0, 45.01], [6.0, 45.02]]  # ~2,2 km plein nord
    pts = resample(line, 100)
    total = hav(line[0], line[-1])
    assert len(pts) == int(total // 100) + 2  # départ + un point / 100 m + arrivée
    assert all(hav(a, b) == pytest.approx(100, abs=0.5) for a, b in zip(pts, pts[1:-1]))
    s = stats([1000 + 8 * i for i in range(21)])  # 2 km à 8 %
    assert s == {"km": 2.0, "d_plus": 160, "pente_moy": 8.0, "pente_max_km": 8.0}


def test_despike_tunnel():
    z = [1000, 1008, 1016, 1100, 1150, 1040, 1032, 1040]  # bosse de 3 points = tunnel
    out, n = despike(z)
    assert n == 2  # 1100 et 1150 ; 1040 revient dans une pente plausible depuis 1016
    assert out[:3] == z[:3] and out[-2:] == z[-2:]
    assert all(abs(b - a) <= 20 for a, b in zip(out, out[1:]))
    assert despike([1000, 1010, 1020]) == ([1000, 1010, 1020], 0)


def test_zone_et_difficulte():
    from build_cols import noter_difficulte, zone
    assert zone({"massif": "Alpes", "departement": "Vaucluse"}) == "Alpes du Sud et Provence"
    assert zone({"massif": "Alpes", "departement": "Savoie"}) == "Alpes du Nord"
    assert zone({"massif": "Jura", "departement": "Ain"}) == "Jura"
    cols = [{"id": str(i), "annees_tour": [1990] * i, "vues_wiki_12m": 100 * i} for i in range(6)]
    noter_difficulte(cols)
    assert [c["difficulte"] for c in cols] == [3, 3, 2, 2, 1, 1]  # les plus connus = faciles
    assert cols[5]["notoriete"] == 100 and cols[0]["notoriete"] == 0


def test_note_photo():
    from photos import note
    base = {"largeur": 4000, "hauteur": 2600, "mime": "image/jpeg", "labels": ""}
    belle = note("File:Col au lever du soleil.jpg", {**base, "labels": "quality"})
    banale = note("File:Col au lever du soleil.jpg", base)
    panneau = note("File:Panneau du col.jpg", base)
    portrait = note("File:Col.jpg", {**base, "largeur": 2000, "hauteur": 3000})
    assert belle > banale > portrait and banale > panneau
    assert note("File:Profil.svg", {**base, "mime": "image/svg+xml"}) is None


def test_note_photo_sujet():
    from photos import note
    base = {"largeur": 4000, "hauteur": 2600, "mime": "image/jpeg", "labels": ""}
    nomme = note("File:Col du Galibier en été.jpg", base, "Col du Galibier", True)
    ailleurs = note("File:Vue sur les montagnes.jpg", base, "Col du Galibier", False)
    course = note("File:Tour de France 2016 stage 3.jpg", base, "Col du Galibier")
    ancien = note("File:Col de Vars, voiture Berliet du PLM.jpg", base, "Col de Vars")
    assert nomme > ailleurs > course and ailleurs > ancien


def test_calendrier_fige():
    from calendrier import etendre
    cols = [{"id": f"c{n}{i}", "difficulte": n} for n in (1, 2, 3) for i in range(3)]
    # 2026-11-16 est un lundi : facile, facile, moyen, moyen, moyen, expert, expert
    cal = etendre({"premier_jour": "2026-11-16", "jours": []}, cols)
    niveaux = [int(i[1]) for i in cal["jours"]]
    assert niveaux[:7] == [1, 1, 2, 2, 2, 3, 3]
    assert sorted(cal["jours"]) == sorted(c["id"] for c in cols)  # chaque col une fois
    # un col ajouté plus tard : les jours déjà programmés ne bougent pas, il arrive à la fin
    plus = etendre(cal, [{"id": "c1-nouveau", "difficulte": 1}] + cols)
    assert plus["jours"][:-1] == cal["jours"] and plus["jours"][-1] == "c1-nouveau"
    with pytest.raises(SystemExit):  # retirer un col déjà programmé casserait une réponse passée
        etendre(cal, cols[1:])


def test_du_pied_au_sommet():
    assert du_pied_au_sommet([600, 550, 500, 520, 600, 700, 800]) == [500, 520, 600, 700, 800]  # descente initiale coupée
    assert du_pied_au_sommet([300, 400, 500, 450, 600]) == [300, 400, 500, 450, 600]  # replat en montée : on ne touche à rien
    assert du_pied_au_sommet([300, 400, 500, 600, 700, 700, 690]) == [300, 400, 500, 600, 700]  # après le col : coupé


def test_verifier_recits():
    from verifier_recits import nombres, normaliser, verifier_bloc
    assert normaliser("l’armée\u00a0: 2\u202f108 m – haut") == "l'armée : 2 108 m - haut"
    assert nombres("Il atteint 2 108 mètres, 5,5 %, 1re catégorie") == {"2108", "55", "1"}
    page = "Il atteint 2 108 mètres d’altitude. Il a été franchi à 36 reprises par le Tour."
    bon = {"histoire": "À 2 108 m, franchi 36 fois.", "histoire_extraits": ["Il atteint 2 108 mètres d'altitude.", "franchi à 36 reprises par le Tour"]}
    assert verifier_bloc("histoire", bon, page) == []
    assert verifier_bloc("histoire", {**bon, "histoire": "À 3 000 m, franchi 36 fois."}, page)  # chiffre inventé
    assert verifier_bloc("histoire", {**bon, "histoire_extraits": ["Il atteint 2 500 mètres d'altitude."]}, page)  # extrait inventé
    assert verifier_bloc("histoire", {"histoire": "Du texte sans preuve."}, page)  # aucun extrait


def test_imposer_echange_sans_perdre_de_col():
    from calendrier import imposer

    cal = {"premier_jour": "2026-11-15", "jours": ["a", "b", "c", "d"]}
    assert imposer(cal, {2: "d"})["jours"] == ["a", "d", "c", "b"]
    assert imposer(cal, {2: "b"})["jours"] == ["a", "b", "c", "d"]  # déjà en place : rien ne bouge
    assert imposer(cal, {9: "d"})["jours"] == ["a", "b", "c", "d"]  # jour pas encore programmé : ignoré
    assert imposer(cal, {1: "z"})["jours"] == ["z", "b", "c", "d"]  # col neuf : l'ancien sera reprogrammé à la suite
