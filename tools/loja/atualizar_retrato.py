#!/usr/bin/env python3
"""Traz para o site o que o NF Finance diz agora: estoque, sabores, preço e regras de entrega (/api/loja, só leitura).
  python3 tools/loja/atualizar_retrato.py      depois: gerar_catalogo.py, gerar_seo.py, gerar_produtos.py
A página lê ao vivo no aparelho do cliente, mas o Google e as IAs leem o que está escrito nela: rodar antes de publicar."""
import json, os, urllib.request
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); E = os.path.join(R, "tools/loja/estoque.json"); P = os.path.join(R, "tools/catalogo/produtos.json")
vivo = json.load(urllib.request.urlopen("https://nfsuplementosvotu.com.br/api/loja", timeout=30)); loja = json.load(open(E, encoding="utf-8")); cat = json.load(open(P, encoding="utf-8"))
assert set(vivo["produtos"]) == set(loja["produtos"]), set(vivo["produtos"]) ^ set(loja["produtos"])
for s in loja["produtos"]: loja["produtos"][s] = {"tem": vivo["produtos"][s]["tem"], "itens": [{k: v for k, v in i.items() if k != "id" and v is not None} for i in vivo["produtos"][s]["itens"]]}
loja["config"]["gratisAcima"] = vivo["config"]["gratisAcima"]; loja["config"]["feriados"] = vivo["config"]["feriados"]; loja["config"]["entregas"] = vivo["config"]["entregas"]; n = 0
for c in cat["categorias"]:
    for p in c["itens"]:
        it = loja["produtos"][p["id"]]["itens"]; menor = min([i["preco"] for i in it if i["tem"]] or [i["preco"] for i in it]); novo = ("%.2f" % menor).replace(".", ","); tem = loja["produtos"][p["id"]]["tem"]
        if p["preco"].replace(".", "") != novo: print("preço:", p["id"], p["preco"], "->", novo); p["preco"] = novo; n += 1
        if "estoque" in p: p["estoque"] = tem
json.dump(loja, open(E, "w", encoding="utf-8"), ensure_ascii=False, indent=1); json.dump(cat, open(P, "w", encoding="utf-8"), ensure_ascii=False, indent=1); V = loja["produtos"].values()
print("retrato: %d produtos, %d opções, %d produtos com estoque, %d preços mudados" % (len(loja["produtos"]), sum(len(v["itens"]) for v in V), sum(v["tem"] for v in V), n))
