#!/usr/bin/env python3
"""O nome do sabor e do produto vem digitado do NF Finance e entra nas paginas. Se vier codigo no lugar do nome, a pagina continua com as mesmas pecas (29/12/2026).
  python3 tools/loja/texto_perigoso.test.py      so monta as paginas na memoria, nao grava nada"""
import json, os, sys
from html.parser import HTMLParser
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import gerar_catalogo as C, gerar_seo as S, gerar_produtos as P
MAU = '</script><script>alert(1)</script><img src=x onerror=alert(1)><!--<script>"\'&'

class Pecas(HTMLParser):
    def __init__(self, s): super().__init__(); self.tags = []; self.json = False; self.cru = 0; self.feed(s); self.close()
    def handle_starttag(self, t, a): self.tags.append(t); self.json = t == "script" and "json" in (dict(a).get("type") or "")
    def handle_endtag(self, t): self.json = False
    def handle_data(self, d): self.cru += self.json and "<" in d

def paginas(sujo=""):
    prods, _ = S.produtos_do_catalogo(); arts = [x for x in json.loads(S.rd("tools/blog/artigos.json")) if not x.get("rascunho")]; S.NO_AR.update(x["slug"] for x in arts)
    if sujo:
        for p in prods + list(C.POR_ID.values()):
            for k in ("nome", "falado", "marca", "desc"):
                if p.get(k): p[k] += sujo
        for e in C.EST.values():
            for x in e["itens"]:
                if x.get("sabor"): x["sabor"] += sujo
        for a in arts:
            for k in ("h1", "curto", "descricao", "categoria", "cta_msg"): a[k] += sujo
        C.FAQ[:] = [(q + sujo, r + sujo) for q, r in C.FAQ]
    return {"página inicial": C.pagina(), "lista do Google na página inicial": S.schema_catalogo(prods), "página do sachê": P.pagina("byopure-saches"), "página do gel": P.pagina("z2-gel-z2-40g"), "artigo do blog": S.artigo(arts[0], arts), "capa do blog": S.vitrine(arts)}

limpas, sujas = paginas(), paginas(MAU); ruim = 0
for n in limpas:
    a, b = Pecas(limpas[n]), Pecas(sujas[n]); erro = ([f"{len(b.tags) - len(a.tags)} peças a mais"] if a.tags != b.tags else []) + ([f"{b.cru} bloco(s) de dados com '<' cru"] if b.cru else []); ruim += bool(erro)
    assert "alert(1)" in sujas[n], n + ": o texto de teste nem chegou nesta página"
    print(("RUIM " if erro else "ok   ") + n + (": " + ", ".join(erro) if erro else ""))
print(f"{len(limpas) - ruim} ok, {ruim} com defeito"); sys.exit(1 if ruim else 0)
