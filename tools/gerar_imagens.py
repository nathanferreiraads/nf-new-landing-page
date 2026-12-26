#!/usr/bin/env python3
"""NF Suplementos · gerar_imagens.py (26/12/2026). Rodar da raiz: python3 tools/gerar_imagens.py
Foto de cada produto em WebP: catalogo/i/<id>-p.webp (440 px, cartao) e <id>-g.webp (900 px, pagina do produto).
So refaz o que mudou. O original em mockups/ continua sendo a fonte (e a imagem do Google e do WhatsApp)."""
import json, os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def uma(a):
    i, img = a; o = os.path.join(R, "catalogo", img); n = 0
    for suf, lado, q in (("p", 440, 78), ("g", 900, 80)):
        d = os.path.join(R, "catalogo/i", "%s-%s.webp" % (i, suf))
        if os.path.exists(d) and os.path.getmtime(d) >= os.path.getmtime(o): continue
        im = Image.open(o).convert("RGB"); im.thumbnail((lado, lado), Image.LANCZOS); im.save(d, "WEBP", quality=q, method=5); n += 1
    return n
if __name__ == "__main__":
    os.makedirs(os.path.join(R, "catalogo/i"), exist_ok=True)
    L = [(p["id"], p["img"]) for c in json.load(open(os.path.join(R, "tools/catalogo/produtos.json"), encoding="utf-8"))["categorias"] for p in c["itens"]]
    with ProcessPoolExecutor(4) as ex: n = sum(ex.map(uma, L))
    t = lambda s: sum(os.path.getsize(os.path.join(R, "catalogo/i", f)) for f in os.listdir(os.path.join(R, "catalogo/i")) if f.endswith(s)) // 1024
    print("ok: %d imagens novas; cartoes %d KB, paginas %d KB" % (n, t("-p.webp"), t("-g.webp")))
