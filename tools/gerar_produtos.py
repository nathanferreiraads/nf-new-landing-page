#!/usr/bin/env python3
"""
NF Suplementos · gerar_produtos.py (26/12/2026)
Rodar da raiz, DEPOIS dos outros:  python3 tools/gerar_catalogo.py && python3 tools/gerar_seo.py && python3 tools/gerar_produtos.py

Uma pagina leve por produto: catalogo/<id>/index.html. O catalogo continua leve: a ficha so carrega para quem abre.
  produtos.json (nome, preco)  +  fichas.json (rotulo do fabricante)  +  textos.json (para que serve, por tipo)  +  loja/estoque.json
Sem ficha, a pagina sai sem a tabela: nada e inventado. Acrescenta as paginas ao sitemap.xml e ao llms-full.txt.
"""
import json, os, re, shutil
from gerar_catalogo import RAIZ, SITE, WA, WA_SVG, D, EST, LOJA, esc, centavos, reais, wa, por_sabor, ofertas
rd = lambda p: open(os.path.join(RAIZ, p), encoding="utf-8").read()
TX = json.loads(rd("tools/catalogo/textos.json")); FI = json.loads(rd("tools/catalogo/fichas.json"))
CSS = re.sub(r"\n+", "\n", rd("tools/catalogo/produto.css"))
CATS = {p["id"]: c for c in D["categorias"] for p in c["itens"]}; PROD = {p["id"]: p for c in D["categorias"] for p in c["itens"]}
LISTA = [i for i in PROD if CATS[i]["id"] != "acessorios"]
FILHOS = re.compile(r"^(açúcares|gorduras? (saturada|trans|mono|poli)|lactose|polióis|epa|dha)", re.I)   # no rotulo vem recuado

def rotulo(i):
    """a tabela nutricional como no rotulo. So numero publicado; coluna %VD quando o fabricante publica."""
    f = FI.get(i); nome = PROD[i]["falado"]
    if not f: return f'<p class="fonte">Ainda não temos a tabela deste produto conferida com o fabricante. <a href="{esc(wa("Olá! Me manda a foto do rótulo: " + nome + "?"))}" target="_blank" rel="noopener" data-produto="rótulo: {esc(nome)}">Peça a foto do rótulo no WhatsApp</a>.</p>'
    m = re.match(r"^[\d.,]+ ?(kg|g|mg|ml|mcg)", f["porcao"]); col = m[0] if m else "Porção"; vd = any(len(t) > 2 for t in f["tabela"])
    linhas = "".join('<tr%s><th scope="row">%s</th><td>%s</td>%s</tr>' % (' class="f"' if FILHOS.match(t[0]) else "", esc(t[0]), esc(t[1]), ("<td>%s</td>" % esc(t[2] if len(t) > 2 else "")) if vd else "") for t in f["tabela"])
    doses = ('<p>Porções por embalagem: %s</p>' % f["doses"]) if f["doses"].isdigit() and int(f["doses"]) > 1 else ""
    fonte = ("Fonte: rótulo publicado pelo fabricante" if f["oficial"] else "Fonte: foto do rótulo publicada por loja revendedora") + ", lido em " + f["lido"] + ". "
    if f.get("parcial"): fonte += "Mostramos só os ingredientes que conseguimos confirmar; os demais estão na embalagem. "
    if f["sabor"]: fonte += "Tabela do sabor " + f["sabor"] + "; os outros podem mudar um pouco. " + (f["nota"] + " " if f.get("nota") else "")
    al = '<p class="alerg"><b>%s</b></p>' % esc(f["alergenicos"].rstrip(".") + ".") if f["alergenicos"] and "FAQ" not in f["alergenicos"] else ""
    return f'<div class="rot-n"><p class="rot-t">Informação nutricional</p>{doses}<p>Porção: {esc(f["porcao"])}</p><table><thead><tr><td></td><th scope="col">{esc(col)}</th>{"<th scope=col>%VD*</th>" if vd else ""}</tr></thead><tbody>{linhas}</tbody></table>{"<p class=vd>*Percentual de valores diários fornecidos pela porção.</p>" if vd else ""}</div>{al}<p class="fonte">{esc(fonte)}Vale sempre o que está na embalagem.</p>'

def frase(s):
    """rotulo em CAIXA ALTA vira frase normal; cada frase comeca com maiuscula"""
    s = s.lower() if s == s.upper() else s
    return re.sub(r"(^|\. )([a-zà-ú])", lambda m: m[1] + m[2].upper(), s)

def aviso(i):
    """o aviso do tipo do produto, ou o que vale so para este (gel com cafeina)"""
    a = TX.get("aviso_por_id", {}).get(i) or TX["tipos"][TX["por_id"][i]].get("aviso")
    return f'<p class="aviso">{esc(TX["avisos"][a])}</p>' if a else ""

def ficha(i):
    """o resumo do pop-up do catalogo (que busca este pedaco na pagina do produto) e da propria pagina"""
    tx = TX["tipos"][TX["por_id"][i]]; f = FI.get(i)
    return f'''<div class="ficha" id="ficha-texto">
<section><h2>Para que serve</h2><p>{esc(tx["serve"])}</p></section>
<section><h2>Por que tomar</h2><ul class="dores">{"".join("<li><b>%s</b> %s</li>" % (esc(a), esc(b)) for a, b in tx["porque"])}</ul></section>
{('<section><h2>Como usar</h2><p>' + esc(f["uso"]) + '</p></section>') if f and f["uso"] else ""}
<details class="tab"><summary>Ver tabela nutricional</summary>{rotulo(i)}</details>
{aviso(i)}
</div>'''

def parecidos(i):
    t = TX["por_id"][i]; c = CATS[i]["id"]
    L = [x for x in LISTA if x != i and (TX["por_id"][x] == t or CATS[x]["id"] == c)]
    return sorted(L, key=lambda x: (not EST[x]["tem"], TX["por_id"][x] != t))[:4]

def mini(x):
    p = PROD[x]
    return f'<a class="mini{"" if EST[x]["tem"] else " sem"}" href="/catalogo/{x}/"><span class="mini-i"><img src="/catalogo/i/{x}-p.webp" alt="" loading="lazy" decoding="async" width="200" height="200"></span><span class="mini-n">{esc(p["falado"])}</span><span class="mini-p">{"a partir de " if por_sabor(x) else ""}R$ {reais(centavos(p["preco"]))}{"" if EST[x]["tem"] else " · esgotado"}</span></a>'

def pagina(i):
    p = PROD[i]; c = CATS[i]; e = EST[i]; t = TX["por_id"][i]; tx = TX["tipos"][t]; f = FI.get(i); url = f"{SITE}/catalogo/{i}/"; preco = centavos(p["preco"])
    nome = p["falado"]; sab = [x for x in e["itens"] if x.get("sabor")]; tem = e["tem"]; ps = por_sabor(i)
    faixa = f"de R$ {reais(preco)} a R$ {reais(max(c for _, c in ps))}" if ps else ""; sabores = ", ".join(x["sabor"] for x in sab)
    if ps: sabores = ", ".join(f"{s} R$ {reais(c)}" for s, c in ps) + "".join(f", {x['sabor']} (esgotado)" for x in sab if x["sabor"] not in dict(ps))
    desc = (f["o_que_e"] if f else tx["serve"]); meta = f"{nome} {faixa or 'por R$ ' + reais(preco)} em Votuporanga. {desc}"; meta = meta if len(meta) <= 158 else meta[:155].rsplit(" ", 1)[0].rstrip(",.;") + "..."
    faq = list(tx["faq"])
    if f and f["alergenicos"]: faq.insert(0, ["Tem glúten ou lactose?", ("" if "segundo o fabricante" in f["alergenicos"].lower() else "O rótulo informa: ") + frase(f["alergenicos"].rstrip(".")) + ". Confira sempre a embalagem."])
    faq.append(["Entrega hoje em Votuporanga?", "Pedido até as 14h, de segunda a sexta, sai no mesmo dia, se o produto estiver a pronta entrega. A entrega é grátis em Votuporanga, em qualquer valor."])
    ld = [{"@context": "https://schema.org", "@type": "Product", "@id": url + "#produto", "name": nome, "sku": i, "brand": {"@type": "Brand", "name": p["marca"]}, "category": c["titulo"], "image": SITE + "/catalogo/" + p["img"], "description": desc,
           "offers": ofertas(i, {"@type": "Offer", "url": url, "price": "%.2f" % (preco / 100), "priceCurrency": "BRL", "itemCondition": "https://schema.org/NewCondition", "availability": "https://schema.org/" + ("InStock" if tem else "OutOfStock"), "seller": {"@id": SITE + "/#store"}, "areaServed": {"@type": "City", "name": "Votuporanga"}})},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": n, "name": a, "item": b} for n, (a, b) in enumerate([("Início", SITE + "/"), (c["titulo"], SITE + "/#" + c["id"]), (nome, url)], 1)]},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}]
    if f: ld[0]["additionalProperty"] = [{"@type": "PropertyValue", "name": a + " por porção", "value": x[1]} for a, *x in [(t[0], *t) for t in f["tabela"][:12]]]
    dados = json.dumps({"id": i, "nome": nome, "itens": e["itens"], "config": {k: v for k, v in LOJA["config"].items() if k != "corte_leia"}}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    if f: faq.insert(0, ["O que é o " + nome + "?" if not re.match(r"(Creatina|Beta|Vitamina|Melatonina|Cafeína|Glutamina|Arginina|Própolis|Coenzyme|Palatinose|Maltodextrina|Dextrose|Pasta)", nome) else "O que é a " + nome + "?", f["o_que_e"]])
    lds = "".join('<script type="application/ld+json">%s</script>\n' % json.dumps(x, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") for x in ld)
    return f'''<!DOCTYPE html>
<html lang="pt-BR" data-nf-id="{i}" data-nf-produto="{esc(nome)}" data-nf-valor="{preco / 100:.2f}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(nome)} em Votuporanga: preço{" e tabela" if f and f.get("tabela") else ""} | NF Suplementos</title>
<meta name="description" content="{esc(meta)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="NF Suplementos">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{esc(nome)} · {faixa or 'R$ ' + reais(preco)}">
<meta property="og:description" content="{esc(desc[:200])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/catalogo/{esc(p['img'])}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/catalogo/logo-nf.png">
<meta name="theme-color" content="#FFFFFF">
<link rel="preload" as="image" href="/catalogo/i/{i}-g.webp" fetchpriority="high">
{lds}
<!-- rastreio da NF: ANTES do GTM -->
<script src="/js/nf-rastreio.js"></script>
<script>(function(w,d,s,l,i){{w[l]=w[l]||[];w[l].push({{'gtm.start':new Date().getTime(),event:'gtm.js'}});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);}})(window,document,'script','dataLayer','GTM-MN4V6NWL');</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&display=swap" rel="stylesheet">
<style>
{CSS}</style>
</head>
<body>
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-MN4V6NWL" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<header class="topo"><a class="marca" href="/" aria-label="NF Suplementos, página inicial"><img src="/catalogo/logo-nf.svg" alt="NF Suplementos" width="200" height="236"></a><a class="volta" href="/#{c['id']}">Ver catálogo</a></header>
<nav class="trilha" aria-label="Você está em"><a href="/">Catálogo</a> › <a href="/#{c['id']}">{esc(c['titulo'])}</a></nav>
<main>
<div class="foto{' sem' if not tem else ''}"><img src="/catalogo/i/{i}-g.webp" alt="{esc(nome)}" width="900" height="900" fetchpriority="high"></div>
<div class="compra">
<p class="p-marca">{esc(p['marca'])}</p>
<h1>{esc(nome)}</h1>
<p class="preco"{(' data-de="%s"' % p["de"].replace(".", "").replace(",", ".")) if p.get("de") else ""}>{("<s>R$ " + esc(p["de"]) + "</s>") if p.get("de") and float(p["de"].replace(".", "").replace(",", ".")) * 100 > preco + .5 else ""}{"<small>a partir de</small>" if ps else ""}<strong>R$ {reais(preco)}</strong> <span class="selo{'' if tem else ' selo-fim'}">{"Pronta entrega" if tem else "Esgotado"}</span></p>
<div id="acao">{("<p class=sabs>Sabores: " + esc(sabores) + "</p>") if sab else ""}</div>
<p class="entrega" id="entrega">Entrega grátis em Votuporanga.</p>
<a class="duvida" href="{esc(wa("Olá! Tenho uma dúvida sobre: " + nome + "."))}" target="_blank" rel="noopener" data-produto="dúvida: {esc(nome)}">{WA_SVG}Tirar dúvida no WhatsApp</a>
</div>
<div class="texto">
{ficha(i)}
<section><h2>Perguntas</h2>{"".join("<details><summary>%s</summary><p>%s</p></details>" % (esc(q), esc(a)) for q, a in faq)}</section>
</div>
</main>
<section class="mais"><h2>{"Veja também" if tem else "Parecidos na loja"}</h2><div class="minis">{"".join(mini(x) for x in parecidos(i))}</div></section>
<footer class="rodape"><p><b>NF Suplementos</b> · Votuporanga-SP · Seg a sex 9h às 18h · Sáb 9h às 12h</p><p>Suplementos não são medicamentos e não substituem uma alimentação equilibrada. <a href="/">Catálogo</a> · <a href="/blog/">Blog</a></p></footer>
<script type="application/json" id="loja">{dados}</script>
<script src="/catalogo/entrega.js" defer></script>
<script src="/catalogo/produto.js" defer></script>
</body>
</html>
'''
if __name__ == "__main__":
    for n in os.listdir(os.path.join(RAIZ, "catalogo")):   # produto que saiu do catalogo: a pagina gerada sai junto
        d = os.path.join(RAIZ, "catalogo", n, "index.html")
        if os.path.exists(d) and "data-nf-id=" in open(d, encoding="utf-8").read(400) and n not in LISTA: shutil.rmtree(os.path.dirname(d))
    tam = 0
    for i in LISTA:
        os.makedirs(os.path.join(RAIZ, "catalogo", i), exist_ok=True); s = pagina(i); tam += len(s.encode()); open(os.path.join(RAIZ, "catalogo", i, "index.html"), "w", encoding="utf-8").write(s)
    sm = re.sub(r"  <url><loc>[^<]*/catalogo/[a-z0-9-]+/</loc>.*?</url>\n", "", rd("sitemap.xml")); dia = re.search(r"nfsuplementosvotu\.com\.br/</loc><lastmod>([\d-]+)", sm)[1]
    sm = sm.replace("</urlset>", "".join(f"  <url><loc>{SITE}/catalogo/{i}/</loc><lastmod>{dia}</lastmod><priority>{'0.8' if EST[i]['tem'] else '0.6'}</priority></url>\n" for i in LISTA) + "</urlset>")
    open(os.path.join(RAIZ, "sitemap.xml"), "w", encoding="utf-8").write(sm)
    ll = rd("llms-full.txt").split("\n## Ficha de cada produto")[0].rstrip("\n") + "\n\n## Ficha de cada produto (pagina propria)\n"
    for i in LISTA:
        f = FI.get(i); ll += f"- [{PROD[i]['falado']}]({SITE}/catalogo/{i}/)" + (f": {f['o_que_e']} Porção {f['porcao']}: " + ", ".join(f"{x[0]} {x[1]}" for x in f["tabela"][:8]) + "." if f else "") + "\n"
    open(os.path.join(RAIZ, "llms-full.txt"), "w", encoding="utf-8").write(ll)
    # o catalogo busca os textos de todos os produtos de uma vez, com a pagina parada: a janela do produto abre pronta
    fj = json.dumps({i: re.sub(r"\s*\n\s*", "", ficha(i)).replace(' id="ficha-texto"', "") for i in LISTA}, ensure_ascii=False, separators=(",", ":")); open(os.path.join(RAIZ, "catalogo/fichas.json"), "w", encoding="utf-8").write(fj)
    print("ok: %d paginas de produto, %d com tabela, media %d KB" % (len(LISTA), sum(i in FI for i in LISTA), tam // len(LISTA) // 1024))
