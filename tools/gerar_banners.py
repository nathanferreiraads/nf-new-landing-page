#!/usr/bin/env python3
"""NF Suplementos · gerar_banners.py (27/12/2026). Rodar da raiz: python3 tools/gerar_banners.py <pasta com pre.png, massa.png...>
Cada cena e uma foto 4:5 com o terço de cima vazio (o titulo entra em HTML por cima). Daqui saem os recortes:
  b-<tema>.webp e b-<tema>-m.webp   celular, a foto inteira (1080 e 720 px)
  b-<tema>-pc.webp                  computador, 6:5, so a parte dos produtos
  b-<tema>-q.webp                   quadrada, cartoes da pagina inicial
Os originais (3 MB cada) ficam na pasta do cliente, em Criativos/Dezembro 2026/Banners do site (27-12)."""
import os, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = sys.argv[1]; D = os.path.join(R, "catalogo/mockups")
TOPO_PC = {"pre": .300, "massa": .333, "cafe": .290, "termo": .318, "geis": .333}   # onde comeca o recorte do computador (fracao da altura)
for t, y in TOPO_PC.items():
    im = Image.open(os.path.join(P, t + ".png")).convert("RGB"); w, h = im.size; assert abs(w / h - .8) < .01, (t, im.size)
    def grava(i, nome, larg, q): i = i.resize((larg, round(i.height * larg / i.width)), Image.LANCZOS); f = os.path.join(D, nome); i.save(f, "WEBP", quality=q, method=6); print(nome, i.size, os.path.getsize(f) // 1024, "KB")
    grava(im, "b-%s.webp" % t, 1080, 80); grava(im, "b-%s-m.webp" % t, 720, 78)
    a = round(w * 5 / 6); c = min(round(h * y), h - a); grava(im.crop((0, c, w, c + a)), "b-%s-pc.webp" % t, 1120, 82)
    grava(im.crop((0, h - w, w, h)), "b-%s-q.webp" % t, 560, 80)
