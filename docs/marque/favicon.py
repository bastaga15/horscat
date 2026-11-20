"""Images de la marque : favicon (tête du chat sur jaune maillot) et logo transparent pour l’image de partage.
Usage (depuis la racine) : python docs/marque/favicon.py docs/marque/logohorscat.jpg static
Écrit aussi docs/marque/favicon-apercu.png (512 px), pour juger le rendu en grand."""
import math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

def oklch(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l, m, s = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    f = lambda c: 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return tuple(round(max(0, min(1, f(c))) * 255) for c in rgb)

ENCRE, JAUNE, CARTON = oklch(0.24, 0.02, 60), oklch(0.87, 0.17, 95), oklch(0.985, 0.012, 88)

src, out = Path(sys.argv[1]), Path(sys.argv[2])
g = np.asarray(Image.open(src).convert("L"))
noir = g < 110
lab, _ = ndimage.label(noir)
corps = lab == lab[780, 1210]          # un point du visage, entre les yeux
chat = ndimage.binary_fill_holes(corps)  # silhouette pleine
yeux = chat & ~corps & ~noir             # le blanc des yeux (les pupilles restent noires)
# tête : du haut des oreilles au cou
x0, x1, y0, y1 = 975, 1455, 480, 960
tete, oeil = chat[y0:y1, x0:x1], yeux[y0:y1, x0:x1]
h, w = tete.shape

def icone(taille, marge=0.10, rayon=0.22):
    k = 8  # suréchantillonnage puis réduction : bords nets
    T = taille * k
    im = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    ImageDraw.Draw(im).rounded_rectangle([0, 0, T - 1, T - 1], radius=int(T * rayon), fill=JAUNE)
    cote = int(T * (1 - 2 * marge))
    echelle = cote / max(h, w)
    tw, th = int(w * echelle), int(h * echelle)
    calque = np.zeros((th, tw, 4), np.uint8)
    t = np.asarray(Image.fromarray(tete).resize((tw, th), Image.LANCZOS)) > 0
    o = np.asarray(Image.fromarray(oeil).resize((tw, th), Image.LANCZOS)) > 0
    calque[t] = (*ENCRE, 255)
    calque[o] = (*CARTON, 255)
    ox, oy = (T - tw) // 2, T - th  # posée sur le bord bas : le cou sort du cadre
    im.alpha_composite(Image.fromarray(calque), (ox, oy))
    return im.resize((taille, taille), Image.LANCZOS)

icone(64).save(out / "favicon.png")
icone(180, marge=0.08, rayon=0).convert("RGB").save(out / "apple-touch-icon.png")  # iOS arrondit lui-même
icone(512).save(Path(__file__).parent / "favicon-apercu.png")
print("ok", ENCRE, JAUNE)

# Logo à fond transparent pour l'image de partage (src/lib/server/og) : le blanc devient transparent, l'encre et les couleurs restent.
logo = np.asarray(Image.open(src).convert("RGB").crop((470, 200, 1950, 1530)).resize((440, 395), Image.LANCZOS)).astype(float)
alpha = 1 - logo.min(axis=2) / 255
couleur = np.where(alpha[..., None] > 0.01, (logo - 255 * (1 - alpha[..., None])) / np.maximum(alpha[..., None], 0.01), 0)
rgba = np.dstack([np.clip(couleur, 0, 255), alpha * 255]).astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(Path(__file__).parents[2] / "src" / "lib" / "server" / "og" / "logo.png")
