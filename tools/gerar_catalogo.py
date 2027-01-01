#!/usr/bin/env python3
"""
NF Suplementos · gerar_catalogo.py (24/11/2026)
Rodar da raiz do repositorio:  python3 tools/gerar_catalogo.py && python3 tools/gerar_seo.py

Monta a PÁGINA INICIAL (index.html: o site é o catálogo desde 28/12/2026, pedido do Nathan) a partir de tools/catalogo/produtos.json (a fonte unica: nome, preco, estoque).
O preco de cada produto mora em UM lugar so. O carrinho (catalogo/carrinho.js) le o preco do proprio card.
Depois, o gerar_seo.py preenche o JSON-LD dos produtos, o llms-full.txt e o sitemap.
"""
import json, os, re, html, datetime
from urllib.parse import quote

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://nfsuplementosvotu.com.br"
WA = "5517997587526"
HOJE = datetime.date.today()
MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()

def esc(s): return html.escape(str(s), quote=True)
def centavos(p): return int(round(float(p.replace(".", "").replace(",", ".")) * 100))
def reais(c): return ("%d,%02d" % (c // 100, c % 100))
def wa(msg): return "https://wa.me/%s?text=%s" % (WA, quote(msg, safe=""))
def em_script(x, sep=(",", ":")):
    """todo dado que vai dentro de <script> passa aqui: sem "<" cru, um nome digitado com codigo nao fecha a etiqueta"""
    return json.dumps(x, ensure_ascii=False, separators=sep).replace("<", "\\u003c")

D = json.load(open(os.path.join(RAIZ, "tools/catalogo/produtos.json"), encoding="utf-8"))
POR_ID = {i["id"]: i for c in D["categorias"] for i in c["itens"]}
CAT_SAB = {i["id"]: i.get("sabores", c.get("sabores", False)) for c in D["categorias"] for i in c["itens"]}
TOTAL = len(POR_ID)
SEM_FICHA = {i["id"] for c in D["categorias"] if c["id"] == "acessorios" for i in c["itens"]}   # acessorio nao tem pagina propria (gerar_produtos.py)
DEST = D["destaque"]
LOJA = json.load(open(os.path.join(RAIZ, "tools/loja/estoque.json"), encoding="utf-8")); EST = LOJA["produtos"]
assert set(EST) == set(POR_ID), set(EST) ^ set(POR_ID)

OPCOES = sum(len(v["itens"]) for v in EST.values()); OPCOES10 = OPCOES // 10 * 10   # "mais de 120 opções": sempre o número real, arredondado para baixo
# as mesmas perguntas na página inicial, na landing page e no llms.txt (tools/loja/duvidas.json)
FAQ = [(q, a.replace("{{produtos}}", str(TOTAL)).replace("{{opcoes}}", str(OPCOES10))) for q, a in json.load(open(os.path.join(RAIZ, "tools/loja/duvidas.json"), encoding="utf-8"))]
FICHA = json.load(open(os.path.join(RAIZ, "tools/loja/ficha.json"), encoding="utf-8"))

WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.607zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>'

def por_sabor(i):
    """[(sabor, centavos)] quando os sabores que tem custam diferente (sache: whey 14,90 e ByoBeef 7,00); [] quando e um preco so"""
    it = [x for x in EST[i]["itens"] if x["tem"]] or EST[i]["itens"]
    return [(x["sabor"], int(round(x["preco"] * 100))) for x in it] if len({x["preco"] for x in it}) > 1 else []
def ofertas(i, o):
    """a oferta que o Google le: uma so ou, quando o preco muda, uma por sabor (para loja ele pede Offer, nao AggregateOffer)"""
    return [{**o, "name": s, "price": "%.2f" % (c / 100)} for s, c in por_sabor(i)] or o

def card(p, destaque=False, sab=False, cls=""):
    sab = p.get("sabores", sab)
    c = centavos(p["preco"]); e = EST[p["id"]]; tem = e["tem"]; sabs = [i["sabor"] for i in e["itens"] if i["tem"] and i.get("sabor")]
    selo = '<span class="selo">Pronta entrega</span>' if tem else '<span class="selo selo-fim">Esgotado</span>'
    # "de" e o preco normal: so aparece quando o preco de agora esta menor (o carrinho.js refaz a conta com o preco ao vivo)
    preco = ("<s>R$ %s</s>" % esc(p["de"]) if p.get("de") and centavos(p["de"]) > c else "") + ("<small>a partir de </small>" if por_sabor(p["id"]) else "") + "<strong>R$ %s</strong>" % reais(c)
    de = ' data-de="%d"' % centavos(p["de"]) if p.get("de") else ""
    ficha = p["id"] not in SEM_FICHA; cl = "p-img" + (" p-img2" if p.get("img2") else "")
    abre, fecha = ('<a class="%s" href="/catalogo/%s/" tabindex="-1" aria-hidden="true">' % (cl, p["id"]), "</a>") if ficha else ('<div class="%s">' % cl, "</div>")
    nome = '<a href="/catalogo/%s/">%s</a>' % (p["id"], esc(p["nome"])) if ficha else esc(p["nome"])
    ver = '<a class="p-ver" href="/catalogo/%s/" aria-label="Tabela e benefícios: %s">Tabela e benefícios</a>' % (p["id"], esc(p["falado"])) if ficha else ""
    return f'''<article class="p{' p-destaque' if destaque else ''}{(' ' + cls) if cls else ''}{'' if tem else ' esgotado'}" data-id="{esc(p['id'])}" data-nome="{esc(p['falado'])}" data-preco="{c}"{de} data-busca="{esc((p['marca'] + ' ' + p['nome'] + ' ' + p['falado'] + ' ' + p['desc']).lower())}">
{abre}{selo}<img src="i/{esc(p['id'])}-p.webp" alt="{esc(p['falado'])}" loading="lazy" decoding="async" width="300" height="300">{('<img src="%s" alt="" loading="lazy" decoding="async" width="300" height="300">' % esc(p['img2'])) if p.get('img2') else ''}{fecha}
<div class="p-txt">
<p class="p-marca">{esc(p['marca'])}</p>
<h3 class="p-nome">{nome}</h3>
<p class="p-desc">{esc(p['desc'])}</p>{('<p class="p-sabor">' + esc(sabs[0] if len(sabs) == 1 else "%d %s" % (len(sabs), "tamanhos" if all(x.startswith("Tamanho") for x in sabs) else "sabores")) + '</p>') if sabs else ''}
</div>
<div class="p-pe">
<p class="p-preco">{preco}</p>
<div class="acao" data-acao></div>{ver}
</div>
</article>'''

def pagina():
    nav = '<a href="#pronta-entrega" class="chip chip-of">Pronta entrega</a>' + "".join(
        '<a href="#%s" class="chip">%s</a>' % (c["id"], esc(c["titulo"])) for c in D["categorias"])
    def ban(i, b):
        r, ct = b["p"].split(",")
        # a foto e inteira no celular e recortada no computador; o titulo entra por cima dela (a cena ja vem com o terco de cima vazio)
        f = esc(b["img"]); prim = i == 0
        return f'''<a class="bn{' bn-claro' if b.get('claro') else ''}" href="{esc(b['href'])}">
<picture><source media="(min-width:760px)" srcset="{f}-pc.webp" width="1120" height="933"><img src="{f}-m.webp" srcset="{f}-m.webp 720w, {f}.webp 1080w" sizes="94vw" width="1080" height="1350" alt="{esc(b['alt'])}"{' fetchpriority="high"' if prim else ' loading="lazy"'} decoding="async"></picture>
<span class="bn-t"><span class="bn-selo">{esc(b['selo'])}</span><span class="bn-h">{esc(b['t'])}</span><span class="bn-s">{b['sub']}</span></span>
<span class="bn-pe"><span class="bn-p"><em>a partir de</em> R$ {r},{ct}</span><span class="bn-cta">{esc(b['cta'])}</span></span></a>'''
    banners = "".join(ban(i, b) for i, b in enumerate(DEST["banners"]))
    dest_html = "".join(card(POR_ID[i], False, CAT_SAB[i]) for i in DEST["produtos"])
    secoes = ""
    for c in D["categorias"]:
        extra = ""
        if c["id"] == "creatina":
            extra = ' <a href="/blog/byopure-em-votuporanga/">A NF é loja parceira da Byopure em Votuporanga: veja qual escolher.</a>'
        secoes += f'''<section class="cat" id="{c['id']}" aria-labelledby="t-{c['id']}">
<header class="cat-h"><h2 id="t-{c['id']}">{esc(c['titulo'])}</h2><p>{esc(c['texto'])}{extra}</p></header>
<div class="grade">
{chr(10).join(card(p, False, c.get('sabores', False)) for p in c['itens'])}
</div>
</section>
'''
    faq_html = "".join('<details><summary>%s</summary><p>%s</p></details>' % (esc(q), esc(a)) for q, a in FAQ)
    faq_ld = em_script({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]})
    atual = "%d de %s de %d" % (HOJE.day, MESES[HOJE.month - 1], HOJE.year)
    css = open(os.path.join(RAIZ, "tools/catalogo/catalogo.css"), encoding="utf-8").read()
    oi = wa("Olá! Vim pelo catálogo e quero tirar uma dúvida.")
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Loja de Suplementos em Votuporanga com Preços | NF Suplementos</title>
<meta name="description" content="NF Suplementos, em Votuporanga-SP: whey, creatina, pré-treino, géis e vitaminas originais, com preço e sabor. Peça pelo site até as 14h e receba no mesmo dia. Entrega grátis na cidade.">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{SITE}/">
<meta name="geo.region" content="BR-SP">
<meta name="geo.placename" content="Votuporanga, São Paulo, Brasil">
<meta property="og:type" content="website">
<meta property="og:site_name" content="NF Suplementos">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="NF Suplementos: loja de suplementos em Votuporanga">
<meta property="og:description" content="{TOTAL} produtos originais com preço e sabor. Entrega grátis em Votuporanga.">
<meta property="og:url" content="{SITE}/">
<meta property="og:image" content="{SITE}/assets/og-nf-suplementos.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="logo-nf.png">
<link rel="alternate" type="text/plain" href="{SITE}/llms-full.txt" title="Catálogo em texto">
<!-- NF-SCHEMA-CATALOGO (gerado por tools/gerar_seo.py a partir do produtos.json; nao editar a mao) -->
<!-- /NF-SCHEMA-CATALOGO -->
<script type="application/ld+json">{em_script(FICHA["store"])}</script>
<script type="application/ld+json">{em_script(FICHA["website"])}</script>
<script type="application/ld+json">{faq_ld}</script>
<meta name="theme-color" content="#FFFFFF">
<!-- rastreio da NF: ANTES do GTM -->
<script src="/js/nf-rastreio.js"></script>
<script src="/js/nf-boneca.js" defer></script>
<script>(function(w,d,s,l,i){{w[l]=w[l]||[];w[l].push({{'gtm.start':
new Date().getTime(),event:'gtm.js'}});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
}})(window,document,'script','dataLayer','GTM-MN4V6NWL');</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-MN4V6NWL" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<a class="pular" href="#pronta-entrega">Ir para os produtos</a>

<header class="topo">
<a class="marca" href="/" aria-label="NF Suplementos, página inicial"><img src="logo-nf.svg" alt="NF Suplementos" width="200" height="236"><span>Votuporanga</span></a>
<a class="header-wa" href="{oi}" target="_blank" rel="noopener" data-produto="catálogo: dúvida no topo">{WA_SVG}<span>Tirar dúvida</span></a>
</header>

<p class="tira"><b>Entrega grátis em Votuporanga.</b> <span id="tira-hora">Pix, link ou na entrega.</span></p>
<section class="banners" aria-label="Destaques da loja"><div class="bn-trilho" id="bn-trilho">{banners}</div><div class="pontos" id="bn-pontos" aria-hidden="true"></div></section>

<section class="abre">
<div class="abre-in">
<h1>Suplementos em Votuporanga <span>Escolha o sabor, feche o pedido aqui e receba em casa.</span></h1>
<ol class="passos">
<li><span><b>Escolha</b> o produto e o sabor</span></li>
<li><span><b>Preencha</b> a entrega e o pagamento</span></li>
<li><span><b>Envie</b> pronto no WhatsApp</span></li>
</ol>
<label class="busca"><span class="so-leitor">Buscar produto ou marca</span>
<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
<input type="search" id="busca" placeholder="Buscar whey, creatina, vitamina..." autocomplete="off" enterkeyhint="search"></label>
</div>
</section>

<nav class="chips" aria-label="Categorias"><div class="chips-in">{nav}</div></nav>

<main id="catalogo">
<p class="busca-info" id="busca-info" hidden></p>
<div class="vazio" id="busca-vazio" hidden>
<p>Não achei esse produto no catálogo. Pergunte para a gente no WhatsApp.</p>
<a class="search-empty" href="{wa("Olá! Procurei um produto no catálogo e não achei. Vocês têm?")}" target="_blank" rel="noopener" data-produto="catálogo: busca sem resultado">Perguntar no WhatsApp</a>
</div>

<section class="ofertas" id="pronta-entrega" aria-labelledby="t-pronta">
<header class="cat-h"><h2 id="t-pronta">{esc(DEST['titulo'])}</h2><p>{esc(DEST['texto'])}</p></header>
<div class="grade">
{dest_html}
</div>
</section>

{secoes}</main>

<section class="faq" id="perguntas" aria-labelledby="t-faq">
<h2 id="t-faq">Perguntas frequentes</h2>
{faq_html}
<p class="faq-mais">Quer entender o que tomar? Leia o <a href="/blog/">blog da NF Suplementos</a>.</p>
</section>

<footer class="rodape">
<p class="rodape-nf">NF Suplementos</p>
<p>Loja de suplementos em Votuporanga-SP. Entrega grátis na cidade.<br>
Seg a sex 9h às 18h · Sáb 9h às 12h · WhatsApp <a class="foot-social" href="https://wa.me/{WA}" target="_blank" rel="noopener">(17) 99758-7526</a> · <a href="https://www.instagram.com/_nfsuplementos" target="_blank" rel="noopener">@_nfsuplementos</a></p>
<p class="rodape-nav"><a href="/landing-page/">Conheça a loja</a><a href="/blog/">Blog</a><a href="#perguntas">Perguntas frequentes</a></p>
<p class="rodape-obs">Preços atualizados em {atual}, sujeitos à disponibilidade. Suplementos não são medicamentos e não substituem uma alimentação equilibrada.</p>
<p class="rodape-feito">Site desenvolvido por <a href="https://nfperformance.com.br/" target="_blank" rel="noopener">NF Performance</a>, agência de tráfego pago.</p>
</footer>

<button type="button" class="barra" id="barra" hidden aria-haspopup="dialog" aria-controls="pedido">
<span class="barra-n" id="barra-n">0</span><span class="barra-t">Ver pedido</span><span class="barra-v" id="barra-v">R$ 0,00</span><small id="barra-g"></small>
</button>

<div class="fundo" id="fundo" hidden></div>
<aside class="pedido" id="pedido" role="dialog" aria-modal="true" aria-labelledby="t-pedido" hidden>
<header class="pedido-h"><i class="alca" aria-hidden="true"></i><button type="button" class="volta" id="voltar" aria-label="Voltar aos produtos do pedido" hidden><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><h2 id="t-pedido">Seu pedido</h2><button type="button" class="fechar" id="fechar" aria-label="Fechar o pedido">×</button></header>
<div class="pedido-corpo">
<p class="pedido-vazio" id="pedido-vazio"><b id="acabou" role="alert"></b>Seu pedido está vazio. Escolha os produtos no catálogo.</p>
<div id="passo1"><div class="gratis" id="gratis" hidden><p id="gratis-t"></p><div class="gratis-b"><i id="gratis-i"></i></div><div class="gratis-add" id="gratis-add"></div></div>
<ul class="itens" id="itens"></ul>
<button type="button" class="mais-prod" id="mais-prod">+ Adicionar mais produtos</button>
<label class="campo" id="obs-caixa" hidden><span>Observação (opcional)</span><textarea id="obs" rows="2" maxlength="200" placeholder="Ex.: deixar na portaria"></textarea></label>
<button type="button" class="limpar" id="limpar">Esvaziar pedido</button></div>
<div id="passo2" hidden>
<p class="quando" id="quando"></p>
<label class="campo" id="cx-nome"><span>Nome</span><input id="f-nome" autocomplete="name" maxlength="80"><small class="erro" id="e-nome" role="alert"></small></label>
<label class="campo" id="cx-tel"><span>WhatsApp com DDD</span><input id="f-tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(17) 99999-9999" aria-describedby="d-tel"><small class="erro" id="e-tel" role="alert"></small><small class="dica" id="d-tel" hidden>Se você parar no meio, a gente pode te chamar por aqui para ajudar.</small></label>
<label class="campo"><span>Onde entregar</span><select id="f-cidade"><option value="votu">Votuporanga</option><option value="outra">Outra cidade da região</option></select></label>
<div role="group" aria-labelledby="r-end"><p class="dica end" id="r-end"><b>Endereço</b> (opcional: se preferir, passe no WhatsApp)</p>
<div class="dupla"><label class="campo"><span>Rua</span><input id="f-rua" autocomplete="address-line1" maxlength="120"></label>
<label class="campo"><span>Número</span><input id="f-numero" maxlength="12"></label></div>
<label class="campo"><span id="rot-bairro">Bairro</span><input id="f-bairro" maxlength="80"></label>
<label class="campo"><span>Complemento ou referência</span><input id="f-ref" maxlength="120"></label></div>
<fieldset class="campo" id="cx-forma"><legend>Como você vai pagar?</legend>{"".join('<label class="opcao"><input type="radio" name="forma" value="%s"><span>%s%s</span></label>' % (a, esc(b), " <em>em até 3x sem juros</em>" if a in ("cartao", "link") else "") for a, b in LOJA["config"]["formas"])}<small class="erro" id="e-forma" role="alert"></small></fieldset>
<label class="campo" id="cx-troco" hidden><span>Troco para quanto? (opcional)</span><input id="f-troco" inputmode="decimal" maxlength="20" placeholder="Ex.: R$ 100"></label>
<p class="p-desc">Usamos seus dados para montar o pedido, falar com você sobre ele e, de forma codificada, medir os nossos anúncios.</p>
</div>
<div id="passo3" hidden><p class="feito">Agora é só enviar a mensagem que abriu no WhatsApp.</p><p class="p-desc">Quando ela chegar, a gente confirma com você o pedido e a entrega. Não abriu ou fechou sem enviar? Toque no botão verde aqui embaixo.</p></div>
<div id="duvida-pedido"></div>
</div>
<footer class="pedido-pe" id="pedido-pe" hidden>
<small class="erro" id="e-geral" role="alert"></small>
<div class="pe-linha"><p class="total"><span id="lin-frete"></span><strong id="total">R$ 0,00</strong></p>
<button type="button" class="enviar azul" id="continuar">Continuar</button>
<button type="button" class="enviar" id="conferir" hidden>{WA_SVG}<span>Enviar no WhatsApp</span></button>
<a class="enviar" id="enviar" href="{wa("Olá! Quero fazer um pedido pelo catálogo.")}" target="_blank" rel="noopener" hidden>{WA_SVG}<span>Enviar no WhatsApp</span></a>
<button type="button" class="enviar" id="de-novo" hidden>{WA_SVG}<span>Abrir o WhatsApp de novo</span></button></div>
</footer>
</aside>
<aside class="pedido popup" id="pop" role="dialog" aria-modal="true" aria-labelledby="t-pop" hidden>
<i class="alca" aria-hidden="true"></i><button type="button" class="fechar" aria-label="Fechar o produto">×</button>
<div class="pedido-corpo"><div class="pop-foto"><img id="pop-img" alt="" width="440" height="440" src="logo-nf.svg"></div>
<div class="pop-cab"><h2 id="t-pop"></h2><p class="pop-desc" id="pop-desc"></p><p class="pop-val"><span id="pop-preco"></span><span id="pop-info"></span></p><div id="pop-duvida"></div></div>
<div class="pop-sab" id="pop-sab" hidden><h3 id="t-sab">Escolha o sabor</h3><ul class="sab-lista" id="sab-lista"></ul></div>
<div class="abas" id="abas"><button type="button" id="aba-b" aria-pressed="true">Benefícios</button><button type="button" id="aba-t" aria-pressed="false">Tabela nutricional</button></div>
<div id="pop-ficha"></div></div>
<footer class="pedido-pe"><div class="pop-gratis" id="pop-gratis" hidden><span id="pop-gratis-t" role="status"></span><div class="gratis-b"><i id="pop-gratis-i"></i></div></div>
<div class="pe-linha"><div class="acao" id="pop-acao"></div><button type="button" class="ver" id="pop-ver" hidden></button></div></footer></aside>

<script type="application/json" id="loja">{em_script(dict(config={k: v for k, v in LOJA["config"].items() if k != "corte_leia"}, produtos=EST))}</script>
<script src="entrega.js" defer></script>
<script src="carrinho.js" defer></script>
<script src="combos.js" defer></script>
</body>
</html>
'''

if __name__ == "__main__":
    # as fotos e os arquivos moram em /catalogo/, e a página agora mora na raiz: todo endereço relativo ganha o caminho inteiro
    h = re.sub(r'\b(src|href|srcset)="((?!https?:|/|#|data:|mailto:|tel:)[^"]+)"', lambda m: '%s="%s"' % (m[1], ", ".join("/catalogo/" + x.strip() for x in m[2].split(",")) if m[1] == "srcset" else "/catalogo/" + m[2]), pagina())
    open(os.path.join(RAIZ, "index.html"), "w", encoding="utf-8").write(h)
    print("ok: index.html (página inicial) com %d produtos e %d opções" % (TOTAL, OPCOES))
