#!/usr/bin/env python3
"""Imagem de compartilhamento (1200x630) de cada artigo, com o titulo: WhatsApp, Google Discover e redes.
Rodar da raiz:  python3 tools/blog/gerar_og.py [slug ...]   (sem slug: so os que ainda nao tem). Depois: gerar_seo.py"""
import json, os, sys, html, subprocess, tempfile, concurrent.futures as cf
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
os.makedirs(os.path.join(RAIZ, "assets/og"), exist_ok=True)
arts = json.load(open(os.path.join(RAIZ, "tools/blog/artigos.json"), encoding="utf-8"))
pedidos = sys.argv[1:]
arts = [a for a in arts if (a["slug"] in pedidos if pedidos else not os.path.exists(os.path.join(RAIZ, "assets/og", a["slug"] + ".jpg")))]
def faz(a):
    with tempfile.TemporaryDirectory() as t:
        tam = 92 if len(a["h1"]) < 48 else 78 if len(a["h1"]) < 62 else 68
        h = f'''<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@600;800&display=block" rel="stylesheet">
<style>*{{margin:0;box-sizing:border-box}}body{{width:1200px;height:630px;background:#fff;font-family:Inter;color:#0A1033;position:relative;overflow:hidden}}
.b{{position:absolute;left:0;top:0;bottom:0;width:22px;background:#0024FF}}.c{{position:absolute;left:90px;right:80px;top:70px;bottom:60px;display:flex;flex-direction:column;justify-content:space-between}}
.t{{display:inline-block;background:#FCFF02;font-weight:800;font-size:26px;letter-spacing:2px;text-transform:uppercase;padding:10px 20px;border-radius:10px}}
h1{{font-family:Anton;font-weight:400;font-size:{tam}px;line-height:1.1;text-transform:uppercase;margin-top:34px}}.f{{display:flex;align-items:center;gap:20px;font-size:27px;font-weight:600;color:#3D4768}}.f img{{width:66px;height:66px;border-radius:14px}}</style>
<div class="b"></div><div class="c"><div><span class="t">{html.escape(a["categoria"])}</span><h1>{html.escape(a["h1"])}</h1></div><div class="f"><img src="file://{RAIZ}/assets/logo.png">NF Suplementos · Votuporanga-SP</div></div>'''
        p = os.path.join(t, "a.html"); png = os.path.join(t, "a.png"); open(p, "w", encoding="utf-8").write(h)
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", f"--user-data-dir={t}/perfil", "--window-size=1200,630",
                        "--virtual-time-budget=6000", f"--screenshot={png}", "file://" + p], check=True, capture_output=True, timeout=50)
        from PIL import Image
        s = os.path.join(RAIZ, "assets/og", a["slug"] + ".jpg"); Image.open(png).convert("RGB").save(s, quality=86, optimize=True); return a["slug"], os.path.getsize(s)
with cf.ThreadPoolExecutor(3) as ex:
    for r in ex.map(faz, arts): print(*r)
