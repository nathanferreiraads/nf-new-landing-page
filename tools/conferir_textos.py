#!/usr/bin/env python3
"""Fiscal de contradição (28/12/2026). O Nathan: "tudo tem que conversar, não dá pra falar uma coisa e depois fazer outra".
Lê todas as páginas públicas e recusa texto que contraria a ficha da loja (tools/loja/ficha.json, duvidas.json e estoque.json).
  python3 tools/conferir_textos.py        roda antes de publicar; sai com 1 se achar problema"""
import glob, html, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); rd = lambda p: open(os.path.join(R, p), encoding="utf-8").read()
E = json.loads(rd("tools/loja/estoque.json")); N = len(E["produtos"]); O = sum(len(v["itens"]) for v in E["produtos"].values()) // 10 * 10; livre = E["config"]["gratisAcima"] == 0
P = sorted(set(["index.html", "landing-page/index.html", "bio/index.html", "404.html", "llms.txt", "llms-full.txt", "catalogo/fichas.json"] + [os.path.relpath(f, R) for f in glob.glob(R + "/blog/**/*.html", recursive=True) + glob.glob(R + "/catalogo/*/index.html")]))
RUIM = [(r"n[ãa]o [ée] bot|atendimento humano|fernanda est[áa] online|falar com a fernanda", "a Lia vai atender e o Dijalma também"), (r"nota fiscal inclu|com nota fiscal|lacrado e nota", "nota só a partir de janeiro"), (r"parceira oficial|loja oficial da byopure", 'a Byopure escreve "loja parceira"'),
        (r"\+ ?200 produtos|mais de 200|200 produtos", "são %d produtos" % N), (r"(?<!mais de )\b\d{3} avalia[çc][õo]es", 'usar "mais de 100"'), (r"s[áa]bado(?:, | )(?:das )?8h|8h às 1[89]h|até as 16h", "horário antigo"), (r"dr\.? ?peanut|nutrata", "marca que saiu"), (r"[^/]nfsuplementosvotu\.com\.br/catalogo(?![/\w])|href=\"/catalogo/?[\"#?]", "o catálogo é a página inicial")]
# fatos fechados pelo Nathan em 29/12/2026: +4.000 clientes e cartao em ate 3x sem juros
RUIM += [(r"\+ ?3\.?[05]00\s+clientes|mais de 3\.?[05]00 clientes", "são +4.000 clientes"), (r"\b(?:2|[4-9]|1[0-2])x sem juros", "o cartão é em até 3x sem juros"),
         (r"cart[ãa]o (?:na entrega )?ou dinheiro na entrega", "dizer até 3x sem juros no cartão")]
RUIM += [(r"a partir de R\$ ?50(?![,.]?\d)|acima de R\$ ?50(?![,.]?\d)", "a entrega é grátis em qualquer valor")] if livre else [(r"gr[áa]tis em qualquer valor", "a entrega grátis tem mínimo")]
# 29/12/2026: as IAs repetiam marca que a loja nao vende porque um artigo do blog ainda citava. Marca conhecida so passa se estiver no catalogo.
VENDE = {p["marca"].lower() for c in json.loads(rd("tools/catalogo/produtos.json"))["categorias"] for p in c["itens"]}
FORA = [m for m in ("Max Titanium", "Black Skull", "ISN", "Growth", "Dr. Peanut", "Nutrata", "New Millen", "Under Labz", "Atlhetica", "Vitafor", "Optimum Nutrition") if m.lower() not in VENDE]
RUIM += [(r"\b(" + "|".join(re.escape(m) for m in FORA) + r")\b", "marca que a loja não vende"), (r"ofertas do m[êe]s", "não tem oferta do mês no site"),
         (r"creatina monohidratada de v[áa]rias marcas", "dizer as marcas que tem"), (r"atende somente Votuporanga", "quem é de fora compra e retira aqui"),
         (r"no mesmo dia,?\s+para pedidos (?:feitos )?at[ée] as 14h(?!,? de segunda)", "faltou dizer de segunda a sexta")]
n = 0
for p in P:
    bruto = rd(p); s = re.sub(r"\s+", " ", html.unescape(bruto)); limpo = re.sub(r"<script(?![^>]*json).*?</script>|<style.*?</style>", "", s, flags=re.S | re.I); texto = re.sub(r"<[^>]+>", " ", limpo)
    for rx, por in RUIM:
        for m in re.finditer(rx, limpo if "href" in rx else limpo + " " + texto, re.I):
            t = limpo if "href" in rx else limpo + " " + texto; print(f"{p}: ...{t[max(0, m.start() - 45):m.end() + 35]}...  ({por})"); n += 1; break
    for q in re.findall(r"(\d+) produtos (?:e mais|originais)", texto): 
        if int(q) != N: print(f"{p}: diz {q} produtos, são {N}"); n += 1
    for q in re.findall(r"mais de (\d+) opções", texto):
        if int(q) != O: print(f"{p}: diz mais de {q} opções, são {O}"); n += 1
    if "—" in texto and not p.startswith("blog"): print(f"{p}: travessão"); n += 1
# o gerar_catalogo.py apaga a lista de produtos que o Google lê e só o gerar_seo.py devolve: sem esta conta, a página ia ao ar sem ela (29/12/2026)
# alergia (T147, rótulo do fabricante): 2W Chocolate branco e Bombom (Rafaello) levam amendoim; o sachê de whey é o de chocolate branco; o 2W Cappuccino tem cafeína
for pag, tem in (("byopure-whey-2w-isolado-conc", ("amendoim", "30 mg de cafeína")), ("byopure-saches", ("amendoim",))):
    av = re.search(r'<p class="aviso">.*?</p>', rd(f"catalogo/{pag}/index.html"), re.S); av = av[0] if av else ""
    for x in tem:
        if x not in av: print(f"catalogo/{pag}: o aviso não fala em {x}"); n += 1
lista = re.search(r'"@type":"ItemList".*?</script>', rd("index.html"), re.S); no_google = lista[0].count('"@type":"ListItem"') if lista else 0
if no_google < N * 0.8: print(f"index.html: a lista de produtos do Google tem {no_google} itens, são {N} produtos. Rode python3 tools/gerar_seo.py"); n += 1
# 29/12/2026: seis géis com cafeína (até 200 mg) estavam sem o aviso que a cápsula tem, e a resposta de glúten saía quebrada ("O rótulo informa: O rótulo informa: contém glúten")
for i, f in json.loads(rd("tools/catalogo/fichas.json")).items():
    if not os.path.exists(os.path.join(R, f"catalogo/{i}/index.html")): continue
    s = html.unescape(rd(f"catalogo/{i}/index.html")); av = re.search(r'<p class="aviso">(.*?)</p>', s); gl = re.search(r"Tem glúten ou lactose\?</summary><p>(.*?)</p>", s)
    if any(re.match(r"cafeína", t[0], re.I) and not re.match(r"0(,0+)? ?m?g", t[1]) for t in f["tabela"]) and not (av and "cafeína" in av[1]): print(f"catalogo/{i}: tem cafeína no rótulo e a página não avisa"); n += 1
    if "um sachê a cada" in s and re.search(r"cafeína", s.split("<h2>Perguntas</h2>")[0], re.I) and "limite por dia" not in s: print(f"catalogo/{i}: manda um sachê a cada 40 minutos e o rótulo limita por dia"); n += 1
    if gl and re.search(r"informa: O rótulo|FAQ|faq|\. [a-zà-ú]", gl[1]): print(f"catalogo/{i}: resposta de glúten quebrada: {gl[1][:90]}"); n += 1
# 29/12/2026: no card dos sachês o whey custa R$ 14,90 e o ByoBeef R$ 7,00, e o Google e as IAs só liam o menor (o Gel Z2 tinha o mesmo defeito).
# O preço escrito é o do NF Finance e, quando muda por sabor, aparece o de cada um. Preço posto à mão no produtos.json também cai aqui.
CAT = {p["id"]: p for c in json.loads(rd("tools/catalogo/produtos.json"))["categorias"] for p in c["itens"]}; brl = lambda v: "R$ " + ("%.2f" % v).replace(".", ",")
def ofertas(s, i):
    """os preços que o Google lê para este produto (dados estruturados da página)"""
    achou = []
    def anda(x):
        if isinstance(x, list): [anda(y) for y in x]
        elif isinstance(x, dict):
            if x.get("@type") == "Product" and x.get("sku") == i: achou.extend(x["offers"] if isinstance(x["offers"], list) else [x["offers"]])
            else: [anda(y) for y in x.values()]
    [anda(json.loads(b)) for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)]
    return sorted({float(o["price"]) for o in achou})
inicio, ias = rd("index.html"), rd("llms-full.txt").split("\n"); minis = [(p, a, html.unescape(b)) for p in P if p.endswith(".html") for a, b in re.findall(r'class="mini[^"]*" href="/catalogo/([a-z0-9-]+)/">.*?class="mini-p">([^<]*)', rd(p), re.S)]
for i, e in E["produtos"].items():
    pr = sorted({x["preco"] for x in ([x for x in e["itens"] if x["tem"]] or e["itens"])}); c = CAT[i]; f = f"catalogo/{i}/index.html"; ruim = []
    if "R$ " + c["preco"].replace(".", "") != brl(pr[0]): ruim.append(f"produtos.json diz R$ {c['preco']} e o NF Finance diz {brl(pr[0])}: rode tools/loja/atualizar_retrato.py")
    for v in re.findall(r"R\$ [\d.]+,\d\d", c["desc"]):
        if v not in [brl(x["preco"]) for x in e["itens"]]: ruim.append(f"a descrição diz {v}, e nenhum sabor custa isso")
    if ofertas(inicio, i) != pr: ruim.append(f"a página inicial diz ao Google {ofertas(inicio, i)}, são {pr}")
    linha = [l for l in ias if l.startswith(f"- {c['marca']} {c['nome'].title()}" + (f" · {c['desc']}" if c["desc"] else "") + ": ")]
    if len(linha) != 1 or not all(brl(v) in linha[0] for v in pr): ruim.append(f"o llms-full.txt não diz {[brl(v) for v in pr]}")
    if os.path.exists(os.path.join(R, f)):
        s = html.unescape(rd(f)); topo = re.search(r'<p class="preco".*?</p>', s, re.S)[0]; corpo = re.sub(r"<script.*?</script>|<style.*?</style>", "", s.split("<body>")[1], flags=re.S)
        if ofertas(rd(f), i) != pr: ruim.append(f"a página dele diz ao Google {ofertas(rd(f), i)}, são {pr}")
        if not all(brl(v) in corpo for v in pr): ruim.append(f"a página dele não escreve {[brl(v) for v in pr if brl(v) not in corpo]}")
        if brl(pr[0]) not in topo or ("a partir de" in topo) != (len(pr) > 1): ruim.append("o preço grande da página não bate com o do cartão")
        for nome, rx in (("descrição", r'<meta name="description" content="([^"]*)'), ("título de quem compartilha", r'<meta property="og:title" content="([^"]*)')):
            if not (brl(pr[0]) in re.search(rx, s)[1] and brl(pr[-1]) in re.search(rx, s)[1]): ruim.append(f"a {nome} não vai de {brl(pr[0])} a {brl(pr[-1])}")
    for p, a, b in minis:
        if a == i and (brl(pr[0]) not in b or b.startswith("a partir de") != (len(pr) > 1)): ruim.append(f"{p} mostra ele por {b!r}")
    for x in ruim: print(f"{i}: {x}"); n += 1
# 01/01/2027: o gerar_seo.py reescreve o sitemap e o llms-full.txt sem as páginas de produto, e quem as põe de volta é o gerar_produtos.py. Fora de ordem, o Google perdia 79 endereços e nada acusava
mapa, fichas = rd("sitemap.xml"), rd("llms-full.txt"); proprias = [i for i in E["produtos"] if os.path.exists(os.path.join(R, f"catalogo/{i}/index.html"))]
for nome, txt in (("sitemap.xml", mapa), ("llms-full.txt", fichas)):
    fora = [i for i in proprias if f"/catalogo/{i}/" not in txt]
    if fora: print(f"{nome}: faltam {len(fora)} de {len(proprias)} páginas de produto. Rode na ordem gerar_catalogo.py, gerar_seo.py, gerar_produtos.py"); n += 1
print(f"{len(P)} páginas lidas, {n} contradições"); sys.exit(1 if n else 0)
