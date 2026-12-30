#!/usr/bin/env python3
"""
NF Suplementos · gerar_seo.py (09/10/2026)
Rodar da raiz do repositorio:  python3 tools/gerar_seo.py

Gera tudo que e SEO/GEO/LLM e precisa bater com o conteudo real, para nunca ficar desatualizado:
  1. index.html (o site é o catálogo)  -> bloco JSON-LD com cada produto e preco (lido dos proprios cards)
  2. blog/<slug>/index.html e blog/index.html  -> a partir de tools/blog/artigos.json + tools/blog/<slug>.html
  3. llms.txt e llms-full.txt  -> o resumo para as IAs (ChatGPT, Gemini, Claude, Perplexity) e o catalogo em texto
  4. sitemap.xml

  5. 404.html e os links dos artigos no rodape da pagina inicial (entre os marcadores NF-GUIAS)

ORDEM: gerar_catalogo.py, gerar_seo.py, gerar_produtos.py. Na primeira vez que as paginas de produto forem criadas, rode de novo
gerar_seo.py e gerar_produtos.py: so na segunda volta os links daqui apontam para as paginas novas.  (o gerar_catalogo reescreve a pagina e apaga o schema dos
produtos; quem devolve o schema e este arquivo). Com --sem-catalogo ele nao toca na página inicial.

Nos artigos (corpo, capsula, FAQ) use, para o preco nunca envelhecer:  {{preco:<id>}}  {{pordose:<id>:<doses>}}
{{produto:<id>|texto}} (link para a pagina do produto, se ela existir, ou para o card no catalogo).

Artigo com "rascunho": true no artigos.json NAO sai no site: fica fora do blog, do sitemap, do llms e dos links. Para publicar,
apague essa linha, acerte a data em "publicado" e rode de novo. Para ver todos numa previa: --com-rascunhos. Trecho de um artigo que
so faz sentido quando outro ja esta no ar:  {{se:<slug>}} ... {{/se}}

Mudou preco no catalogo? Rode de novo. Artigo novo do mes? Escreva o .html em tools/blog/, ponha a linha no
artigos.json e rode de novo. Nada aqui e editado a mao no arquivo gerado.
"""
import json, os, re, html, datetime, subprocess, sys
from urllib.parse import quote
from gerar_catalogo import por_sabor, ofertas

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://nfsuplementosvotu.com.br"
WA = "5517997587526"
HOJE = datetime.date.today().isoformat()

def rd(p): return open(os.path.join(RAIZ, p), encoding="utf-8").read()
def wr(p, s):
    p = os.path.join(RAIZ, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(s)
def txt(s): return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()
def esc(s): return html.escape(s, quote=True)
def mudou_em(p):
    """data da ultima mudanca real do arquivo (git), para o sitemap nao dizer que tudo mudou hoje"""
    try:
        if subprocess.run(["git", "status", "--porcelain", "--", p], cwd=RAIZ, capture_output=True, text=True).stdout.strip(): return HOJE
        return subprocess.run(["git", "log", "-1", "--format=%cs", "--", p], cwd=RAIZ, capture_output=True, text=True).stdout.strip() or HOJE
    except OSError:
        return HOJE
def url_produto(pid):
    """a pagina do produto (gerar_produtos.py), se ja existir; senao, o card dele no catalogo"""
    return f"/catalogo/{pid}/" if os.path.exists(os.path.join(RAIZ, "catalogo", pid, "index.html")) else "/#" + pid

# ------------------------------------------------------------------ 1. catalogo
def produtos_do_catalogo():
    # 24/11/2026: a fonte e o tools/catalogo/produtos.json (o mesmo que monta a pagina pelo gerar_catalogo.py)
    d = json.loads(rd("tools/catalogo/produtos.json"))
    out = []
    for c in d["categorias"]:
        for p in c["itens"]:
            out.append({"id": p["id"], "nome": p["nome"], "marca": p["marca"], "desc": p["desc"], "secao": c["id"], "titulo_secao": c["titulo"],
                        "img": SITE + "/catalogo/" + p["img"], "preco": p["preco"].replace(".", "").replace(",", "."), "de": p.get("de"), "tem": EST[p["id"]]["tem"]})
    global PRODUTO
    PRODUTO = {p["id"]: p for p in out}
    combos = [{"nome": x["nome"], "desc": x["desc"], "preco": x["preco"]} for x in d.get("ofertas", {}).get("combos", [])]
    return out, combos

EST = json.loads(rd("tools/loja/estoque.json"))["produtos"]
DUVIDAS = json.loads(rd("tools/loja/duvidas.json"))
PRODUTO = {}
NO_AR = set()
def reais(v): return ("%.2f" % v).replace(".", ",")
def preencher(t):
    """troca {{preco:id}}, {{pordose:id:doses}} e {{produto:id|texto}} pelo dado do catalogo. Id errado derruba a geracao."""
    t = re.sub(r"\{\{se:([a-z0-9-]+)\}\}(.*?)\{\{/se\}\}", lambda m: m[2] if m[1] in NO_AR else "", t, flags=re.S)
    t = re.sub(r"\{\{preco:([a-z0-9-]+)\}\}", lambda m: "R$ " + reais(float(PRODUTO[m[1]]["preco"])), t)
    t = re.sub(r"\{\{pordose:([a-z0-9-]+):(\d+)\}\}", lambda m: "R$ " + reais(float(PRODUTO[m[1]]["preco"]) / int(m[2])), t)
    t = re.sub(r"\{\{produto:([a-z0-9-]+)\|([^}]+)\}\}", lambda m: '<a href="%s">%s</a>' % (url_produto(PRODUTO[m[1]]["id"]), m[2]), t)
    assert "{{" not in t, t[t.index("{{"):][:80]
    return t

def schema_catalogo(prods):
    itens = []
    for i, p in enumerate(prods, 1):
        prod = {"@type": "Product", "name": "%s %s" % (p["marca"], p["nome"].title()), "brand": {"@type": "Brand", "name": p["marca"]},
                "sku": p["id"], "image": p["img"], "category": p.get("titulo_secao") or p["secao"],
                "offers": ofertas(p["id"], {"@type": "Offer", "price": p["preco"], "priceCurrency": "BRL", "availability": "https://schema.org/" + ("InStock" if p["tem"] else "OutOfStock"),
                           "itemCondition": "https://schema.org/NewCondition", "url": SITE + url_produto(p["id"]), "seller": {"@id": SITE + "/#store"},
                           "areaServed": {"@type": "City", "name": "Votuporanga"}})}
        if p["desc"]: prod["description"] = p["desc"]
        itens.append({"@type": "ListItem", "position": i, "item": prod})
    ld = [{"@context": "https://schema.org", "@type": "ItemList", "name": "Catálogo de suplementos NF Suplementos em Votuporanga",
           "url": SITE + "/", "numberOfItems": len(itens), "itemListElement": itens}]
    return "".join('<script type="application/ld+json">%s</script>\n' % json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in ld)

def gravar_schema_catalogo(prods):
    c = rd("index.html")
    a, b = "<!-- NF-SCHEMA-CATALOGO", "<!-- /NF-SCHEMA-CATALOGO -->"
    i = c.index(a); i = c.index("-->", i) + 3; j = c.index(b)
    c = c[:i] + "\n" + schema_catalogo(prods) + c[j:]
    wr("index.html", c)

# ------------------------------------------------------------------ 2. blog
WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.215zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>'

HEAD_COMUM = '''<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<!-- rastreio da NF: ANTES do GTM -->
<script src="/js/nf-rastreio.js"></script>
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-MN4V6NWL');</script>
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="geo.region" content="BR-SP">
<meta name="geo.placename" content="Votuporanga, São Paulo, Brasil">
<meta name="theme-color" content="#0024FF">
<link rel="icon" type="image/png" href="/assets/logo.png">
<link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700;800&display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700;800&display=swap"></noscript>
<link rel="stylesheet" href="/blog/blog.css">'''

GTM_NOSCRIPT = '<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-MN4V6NWL" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>'

def header(ativo="blog"):
    return f'''<header class="site"><div class="site-inner">
  <a class="logo" href="/"><img src="/assets/logo.png" alt="NF Suplementos" width="34" height="34"><span>NF<small>SUPLEMENTOS · VOTUPORANGA</small></span></a>
  <nav class="menu" aria-label="Menu">
    <a href="/">Catálogo e preços</a><a href="/landing-page/">A loja</a><a href="/blog/"{' class="active"' if ativo == "blog" else ''}>Blog</a><a href="/#perguntas">Dúvidas</a>
  </nav>
  <a class="nav-cta" href="https://wa.me/{WA}?text={quote("Olá! Vim pelo blog da NF Suplementos.", safe="")}" data-produto="blog: botão do topo">Pedir no WhatsApp</a>
</div></header>'''

FOOTER = f'''<footer class="site-foot">
  <div class="flogo">NF SUPLEMENTOS</div>
  <p>Loja de suplementos em Votuporanga-SP · Entrega grátis na cidade, no mesmo dia para pedido até as 14h (seg a sex)<br>
  Seg a sex 9h às 18h · Sáb 9h às 12h · WhatsApp <a href="https://wa.me/{WA}">(17) 99758-7526</a> · <a href="https://www.instagram.com/_nfsuplementos" rel="noopener">@_nfsuplementos</a></p>
  <p class="foot-nav"><a href="/">Catálogo e preços</a> · <a href="/landing-page/">Conheça a loja</a> · <a href="/blog/">Blog</a> · <a href="/#perguntas">Perguntas frequentes</a></p>
  <p class="aviso">Conteúdo educativo. Suplementos não são medicamentos e não substituem uma alimentação equilibrada. Gestantes, lactantes, crianças e pessoas com doenças ou em uso de medicamentos devem consultar médico ou nutricionista.</p>
</footer>'''

AUTOR = {"nome": "Equipe NF Suplementos", "cargo": "Loja de suplementos em Votuporanga-SP",
         "bio": "Quem escreve é a equipe que atende pelo WhatsApp e entrega suplementos originais em Votuporanga todos os dias. Os textos seguem as regras da ANVISA para suplementos alimentares e estudos científicos citados em cada artigo. É informação para você escolher melhor, não orientação individual: para isso, procure um nutricionista ou médico."}

def data_br(iso):
    m = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"]
    d = datetime.date.fromisoformat(iso); return "%d de %s de %d" % (d.day, m[d.month - 1], d.year)

def artigo(a, todos):
    slug = a["slug"]; url = f"{SITE}/blog/{slug}/"
    corpo = preencher(rd(f"tools/blog/{slug}.html"))
    faq = [(q, preencher(r)) for q, r in a.get("faq", [])]
    por_slug = {x["slug"]: x for x in todos}
    rel = [por_slug[s] for s in a.get("relacionados", []) if s in por_slug]
    rel = (rel + [x for x in todos if x not in rel and x["slug"] != slug])[:3]
    og = a.get("imagem") or (f"/assets/og/{slug}.jpg" if os.path.exists(os.path.join(RAIZ, "assets/og", slug + ".jpg")) else "/assets/og-nf-suplementos.jpg")
    msg = a["cta_msg"]
    ld = [
        {"@context": "https://schema.org", "@type": "BlogPosting", "headline": a["h1"], "description": a["descricao"],
         "image": SITE + og, "wordCount": len(txt(corpo).split()), "datePublished": a["publicado"], "dateModified": a.get("atualizado", a["publicado"]),
         "inLanguage": "pt-BR", "mainEntityOfPage": url, "url": url, "articleSection": a["categoria"],
         "author": {"@type": "Organization", "name": AUTOR["nome"], "url": SITE + "/"},
         "publisher": {"@id": SITE + "/#store", "@type": "Store", "name": "NF Suplementos", "logo": {"@type": "ImageObject", "url": SITE + "/assets/logo.png"}},
         "about": a.get("sobre", []), "isPartOf": {"@type": "Blog", "@id": SITE + "/blog/#blog", "name": "Blog NF Suplementos"}},
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Início", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Blog", "item": SITE + "/blog/"},
            {"@type": "ListItem", "position": 3, "name": a["curto"], "item": url}]},
    ]
    if faq:
        ld.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": txt(r)}} for q, r in faq]})
    lds = "\n".join('<script type="application/ld+json">%s</script>' % json.dumps(x, ensure_ascii=False) for x in ld)
    faq_html = ""
    if faq:
        faq_html = '<section class="faq" aria-labelledby="faq-t"><h2 id="faq-t">Perguntas frequentes</h2>\n' + "\n".join(
            f'<details{" open" if i == 0 else ""}><summary>{esc(q)}<span class="plus">+</span></summary><p>{r}</p></details>' for i, (q, r) in enumerate(faq)) + "\n</section>"
    rel_html = "".join(f'<a class="rel-card" href="/blog/{r["slug"]}/"><span class="tag">{esc(r["categoria"])}</span><h3>{esc(r["h1"])}</h3></a>' for r in rel)
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
{HEAD_COMUM}
<title>{esc(a["titulo"])}</title>
<meta name="description" content="{esc(a["descricao"])}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="NF Suplementos">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{esc(a["h1"])}">
<meta property="og:description" content="{esc(a["descricao"])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="article:published_time" content="{a["publicado"]}">
<meta property="article:modified_time" content="{a.get("atualizado", a["publicado"])}">
<meta name="twitter:card" content="summary_large_image">
{lds}
</head>
<body>
{GTM_NOSCRIPT}
{header()}
<nav class="breadcrumb" aria-label="Você está em"><a href="/">Início</a> › <a href="/blog/">Blog</a> › <span>{esc(a["curto"])}</span></nav>
<article>
  <span class="eyebrow">{esc(a["categoria"])}</span>
  <h1>{esc(a["h1"])}</h1>
  <div class="meta">
    <div class="avatar">NF</div>
    <div class="who"><strong>{AUTOR["nome"]}</strong><span>{AUTOR["cargo"]}</span></div>
    <span class="read">{a["leitura"]} min de leitura · Atualizado em <time datetime="{a.get("atualizado", a["publicado"])}">{data_br(a.get("atualizado", a["publicado"]))}</time></span>
  </div>
  <p class="capsula">{preencher(a["capsula"])}</p>
{corpo}
{faq_html}
  <div class="cta-box" id="cta">
    <h2>{esc(a["cta_titulo"])}</h2>
    <p>{a["cta_texto"]}</p>
    <a class="btn-wpp" id="cta-wpp-{slug}" data-produto="blog: {slug}" href="https://wa.me/{WA}?text={quote(msg, safe="")}" target="_blank" rel="noopener">{WA_SVG}{esc(a["cta_botao"])}</a>
    <a class="btn-sec" href="/">Ver catálogo com preços</a>
  </div>
  <div class="author">
    <div class="ava">NF</div>
    <div><h2 class="author-n">{AUTOR["nome"]}</h2><div class="cred">{AUTOR["cargo"]}</div><p>{AUTOR["bio"]}</p></div>
  </div>
</article>
{('<section class="related"><h2 class="rel-title">Leia também</h2><div class="rel-grid">' + rel_html + '</div></section>') if rel_html else ''}
{FOOTER}
</body>
</html>
'''

def resumo(a, n=170):
    t = txt(preencher(a["capsula"]))
    return esc(t if len(t) <= n else t[:n].rsplit(" ", 1)[0].rstrip(",.;:") + "…")

def guias_da_home(arts):
    """links dos artigos no rodape da landing page: e por eles que o Google acha e da peso aos artigos"""
    s = rd("landing-page/index.html"); a, b = "<!-- NF-GUIAS -->", "<!-- /NF-GUIAS -->"
    if a not in s: return
    links = "".join(f'\n        <a href="/blog/{x["slug"]}/">{esc(x["curto"])}</a>' for x in arts)
    i, j = s.index(a) + len(a), s.index(b)
    wr("landing-page/index.html", s[:i] + '\n    <nav class="foot-links" aria-label="Guias do blog">' + links + "\n    </nav>\n    " + s[j:])

def pagina_404():
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
{HEAD_COMUM.replace("index, follow, max-image-preview:large", "noindex, follow")}
<title>Página não encontrada | NF Suplementos</title>
</head>
<body>
{GTM_NOSCRIPT}
{header("")}
<main class="vitrine">
  <span class="eyebrow">Erro 404</span>
  <h1>Essa página não existe</h1>
  <p class="lead">O endereço mudou ou foi digitado errado. O que você procura deve estar em um destes lugares:</p>
  <div class="post-grid">
    <a class="post-card" href="/"><span class="tag">Catálogo</span><h2>Todos os produtos com preço</h2><span class="ler">Abrir o catálogo →</span></a>
    <a class="post-card" href="/blog/"><span class="tag">Blog</span><h2>Guias de suplementação</h2><span class="ler">Abrir o blog →</span></a>
  </div>
</main>
{FOOTER}
</body>
</html>
'''

def vitrine(arts):
    pilar = [a for a in arts if a.get("pilar")]
    outros = [a for a in arts if not a.get("pilar")]
    def card(a, big=False):
        return f'''<a class="post-card{' big' if big else ''}" href="/blog/{a["slug"]}/"><span class="tag">{esc(a["categoria"])}</span><h2>{esc(a["h1"])}</h2><p>{resumo(a)}</p><span class="ler">Ler artigo →</span></a>'''
    migalha = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Início", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": "Blog", "item": SITE + "/blog/"}]}
    ld = {"@context": "https://schema.org", "@type": "Blog", "@id": SITE + "/blog/#blog", "name": "Blog NF Suplementos",
          "description": "Guias sobre whey protein, creatina, pré-treino e suplementação, da NF Suplementos em Votuporanga-SP.",
          "url": SITE + "/blog/", "inLanguage": "pt-BR", "publisher": {"@id": SITE + "/#store"},
          "blogPost": [{"@type": "BlogPosting", "headline": a["h1"], "url": f"{SITE}/blog/{a['slug']}/", "datePublished": a["publicado"]} for a in arts]}
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
{HEAD_COMUM}
<title>Blog de Suplementação: Whey, Creatina e Pré-treino | NF Suplementos Votuporanga</title>
<meta name="description" content="Guias diretos sobre whey protein, creatina, pré-treino e como escolher suplementos originais. Da NF Suplementos, loja com entrega grátis no mesmo dia em Votuporanga-SP.">
<link rel="canonical" href="{SITE}/blog/">
<meta property="og:type" content="website">
<meta property="og:title" content="Blog NF Suplementos">
<meta property="og:description" content="Whey, creatina e pré-treino explicados sem enrolação. NF Suplementos, Votuporanga-SP.">
<meta property="og:url" content="{SITE}/blog/">
<meta property="og:image" content="{SITE}/assets/og-nf-suplementos.jpg">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(migalha, ensure_ascii=False)}</script>
</head>
<body>
{GTM_NOSCRIPT}
{header()}
<main class="vitrine">
  <span class="eyebrow">Blog NF Suplementos</span>
  <h1>Suplementação sem enrolação</h1>
  <p class="lead">Whey, creatina, pré-treino e como escolher bem, explicado por quem entrega suplemento original em Votuporanga todo dia.</p>
  {"".join(card(a, True) for a in pilar)}
  <div class="post-grid">{"".join(card(a) for a in outros)}</div>
</main>
{FOOTER}
</body>
</html>
'''

OPCOES10 = sum(len(v["itens"]) for v in EST.values()) // 10 * 10
def duvidas(n): return [(q, a.replace("{{produtos}}", str(n)).replace("{{opcoes}}", str(OPCOES10))) for q, a in DUVIDAS]

def landing(prods):
    """o que a landing page repete do site sai da mesma fonte: perguntas, "a partir de" e a quantidade de opções"""
    p = "landing-page/index.html"; s = rd(p)
    def entre(s, a, b, novo): i, j = s.index(a) + len(a), s.index(b); return s[:i] + novo + s[j:]
    s = entre(s, "<!-- NF-DUVIDAS -->", "<!-- /NF-DUVIDAS -->", "\n" + "".join(f"            <details><summary>{esc(q)}<span>+</span></summary><p>{esc(a)}</p></details>\n" for q, a in duvidas(len(prods))) + "            ")
    mapa = {}
    for cats in re.findall(r'data-menor="([a-z -]+)"', s):
        ids = [x["id"] for x in prods if x["secao"] in cats.split()]; mapa[cats] = ids
        m = min([i["preco"] for x in ids for i in EST[x]["itens"] if i["tem"]] or [i["preco"] for x in ids for i in EST[x]["itens"]])
        s = re.sub(r'(data-menor="%s"><span class="cur">R\$</span><span class="val">)\d+(</span><span class="cent">),\d\d' % re.escape(cats), lambda k: "%s%d%s,%02d" % (k[1], int(m), k[2], round(m * 100) % 100), s)
    s = entre(s, '<script type="application/json" id="nf-menor">', "</script><!-- /nf-menor -->", json.dumps(mapa, separators=(",", ":")))
    s = re.sub(r'(<b class="nf-opcoes">)\+\d+', lambda k: k[1] + "+%d" % OPCOES10, s); wr(p, s)

# ------------------------------------------------------------------ 3. llms.txt
def llms(prods, combos, arts):
    marcas = sorted({p["marca"] for p in prods})
    base = f'''# NF Suplementos

> Loja de suplementos alimentares em Votuporanga, São Paulo, Brasil. Vende whey protein, creatina, pré-treino, termogênicos, géis e vitaminas originais, com preço, sabor e estoque do dia no site. O pedido é feito no site ou pelo WhatsApp (17) 99758-7526. A entrega em Votuporanga é grátis em qualquer valor, no mesmo dia para pedidos até as 14h, de segunda a sexta.

## Dados da loja
- Nome: NF Suplementos (também conhecida como NF Suplementos Votuporanga)
- Cidade: Votuporanga, SP, Brasil. Atendimento online com entrega; o endereço do estoque é informado pelo WhatsApp para retirada.
- WhatsApp e telefone: +55 17 99758-7526
- Horário: segunda a sexta, 9h às 18h; sábado, 9h às 12h
- Quem atende: a Fernanda e o Dijalma
- Entrega: grátis em Votuporanga, em qualquer valor, no mesmo dia para pedidos até as 14h, de segunda a sexta. Quem é de Valentim Gentil ou de outra cidade retira em Votuporanga, com horário combinado pelo WhatsApp; a entrega em casa é só em Votuporanga.
- Pagamento: Pix, cartão em até 3x sem juros (por link ou na entrega) e dinheiro na entrega
- Catálogo: {len(prods)} produtos e mais de {OPCOES10} opções de sabor e tamanho
- Produtos: originais e lacrados, comprados das marcas ou de distribuidores autorizados
- Marcas: {", ".join(marcas)}
- Instagram: https://www.instagram.com/_nfsuplementos
- Google: {"https://www.google.com/maps/place/?q=place_id:ChIJJ413VvNZvZQRInhUreaYYPE"} (nota 5,0, mais de 100 avaliações)

## Páginas
- [Site com catálogo e preços](https://nfsuplementosvotu.com.br/): todos os produtos, com sabor, preço e estoque, e as perguntas frequentes
- [Conheça a loja](https://nfsuplementosvotu.com.br/landing-page/): quem atende, entrega e como funciona
- [Catálogo em texto](https://nfsuplementosvotu.com.br/llms-full.txt): a lista completa de produtos e preços atualizada
- [Blog](https://nfsuplementosvotu.com.br/blog/): guias de suplementação

## Blog
''' + "\n".join(f'- [{a["h1"]}]({SITE}/blog/{a["slug"]}/): {txt(a["descricao"])}' for a in arts) + "\n\n## Perguntas frequentes\n" + "".join(f"- {q} {r}\n" for q, r in duvidas(len(prods)))
    full = base + f"\n## Catálogo completo (preços em reais, atualizado em {data_br(HOJE)})\n"
    nomes_secao = {"outubro": "Ofertas do mês", "byopure": "Byopure", "nyer": "Nyer Nutrition", "proteinas": "Proteínas (whey)", "creatina": "Creatina",
                   "pretreino": "Pré-treino", "supercoffee": "SuperCoffee", "sudract": "Sudract (endurance)", "endurance": "Endurance e carboidratos",
                   "termogenicos": "Termogênicos", "aminoacidos": "Aminoácidos", "vitaminas": "Vitaminas e saúde", "pastas": "Pastas e barras",
                   "hipercalorico": "Hipercalóricos e carboidratos", "acessorios": "Acessórios"}
    sec = None
    for p in prods:
        if p["secao"] != sec:
            sec = p["secao"]; full += f"\n### {p.get('titulo_secao') or nomes_secao.get(sec, sec)}\n"
        preco = p["preco"].replace(".", ",")
        de = f" (de R$ {p['de']})" if p["de"] and float(p["de"].replace(".", "").replace(",", ".")) > float(p["preco"]) else ""
        valor = ", ".join(f"{s} R$ {reais(c / 100)}" for s, c in por_sabor(p["id"])) or f"R$ {preco}{de}"   # preco que muda por sabor: o de cada um
        full += f"- {p['marca']} {p['nome'].title()}" + (f" · {p['desc']}" if p["desc"] else "") + f": {valor}" + (" (disponível)" if p["tem"] else " (esgotado no momento)") + "\n"
    if combos:
        full += "\n### Combos\n" + "".join(f"- {c['nome'].title()} ({c['desc']}): R$ {c['preco']}\n" for c in combos)
    full += "\nPreços sujeitos a alteração e ao estoque do dia. Para pedir: WhatsApp +55 17 99758-7526.\n"
    return base, full

# ------------------------------------------------------------------ 4. sitemap
def sitemap(arts):
    urls = [(SITE + "/", mudou_em("index.html"), "1.0"), (SITE + "/landing-page/", mudou_em("landing-page/index.html"), "0.6"),
            (SITE + "/blog/", max(a.get("atualizado", a["publicado"]) for a in arts), "0.8")]
    urls += [(f"{SITE}/blog/{a['slug']}/", a.get("atualizado", a["publicado"]), "0.9" if a.get("pilar") else "0.7") for a in arts]
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
        f"  <url><loc>{u}</loc><lastmod>{d}</lastmod><priority>{p}</priority></url>\n" for u, d, p in urls) + "</urlset>\n"

if __name__ == "__main__":
    prods, combos = produtos_do_catalogo()
    if "--sem-catalogo" not in sys.argv: gravar_schema_catalogo(prods)
    arts = json.load(open(os.path.join(RAIZ, "tools/blog/artigos.json"), encoding="utf-8"))
    if "--com-rascunhos" not in sys.argv:
        for a in [x for x in arts if x.get("rascunho")]:
            f = os.path.join(RAIZ, "blog", a["slug"], "index.html")
            if os.path.exists(f): os.remove(f); os.rmdir(os.path.dirname(f))
        print("em rascunho, fora do site:", ", ".join(x["slug"] for x in arts if x.get("rascunho")) or "nenhum")
        arts = [x for x in arts if not x.get("rascunho")]
    NO_AR.update(x["slug"] for x in arts)
    for a in arts:
        wr(f"blog/{a['slug']}/index.html", artigo(a, arts))
    wr("blog/index.html", vitrine(arts))
    guias_da_home(arts); landing(prods)
    wr("404.html", pagina_404())
    base, full = llms(prods, combos, arts)
    wr("llms.txt", base); wr("llms-full.txt", full)
    wr("sitemap.xml", sitemap(arts))
    print(f"ok: {len(prods)} produtos no schema, {len(combos)} combos, {len(arts)} artigos, sitemap com {len(arts) + 3} urls")
