#!/usr/bin/env python3
"""NF Suplementos · gerar_imagens.py (26/12/2026). Rodar da raiz: python3 tools/gerar_imagens.py
Foto de cada produto: catalogo/i/<id>-p.webp (440 px, cartao), <id>-g.webp (900 px, pagina do produto) e <id>-w.jpg (900 px, a que a Lia
manda no WhatsApp, que nao mostra webp). So refaz o que mudou. O original em mockups/ continua sendo a fonte (e a imagem do Google)."""
import json, os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def uma(a):
    i, img = a; o = os.path.join(R, "catalogo", img); n = 0
    for suf, lado, q, tipo in (("p", 440, 78, "webp"), ("g", 900, 80, "webp"), ("w", 900, 82, "jpg")):
        d = os.path.join(R, "catalogo/i", "%s-%s.%s" % (i, suf, tipo))
        if os.path.exists(d) and os.path.getmtime(d) >= os.path.getmtime(o): continue
        im = Image.open(o).convert("RGB"); im.thumbnail((lado, lado), Image.LANCZOS); im.save(d, *(("WEBP",) if tipo == "webp" else ("JPEG",)), quality=q, **({"method": 5} if tipo == "webp" else {"optimize": True})); n += 1
    return n
if __name__ == "__main__":
    os.makedirs(os.path.join(R, "catalogo/i"), exist_ok=True)
    L = [(p["id"], p["img"]) for c in json.load(open(os.path.join(R, "tools/catalogo/produtos.json"), encoding="utf-8"))["categorias"] for p in c["itens"]]
    with ProcessPoolExecutor(4) as ex: n = sum(ex.map(uma, L))
    t = lambda s: sum(os.path.getsize(os.path.join(R, "catalogo/i", f)) for f in os.listdir(os.path.join(R, "catalogo/i")) if f.endswith(s)) // 1024
    print("ok: %d imagens novas; cartoes %d KB, paginas %d KB, WhatsApp %d KB" % (n, t("-p.webp"), t("-g.webp"), t("-w.jpg")))
