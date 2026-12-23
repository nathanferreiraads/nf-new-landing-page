#!/usr/bin/env python3
"""Catalogo de fim de ano da NF (13/12/2026, estoque e precos de 23/12, Estoque-NF-Liquidacao_3.md): SO o que tem na loja, com de/por.
Escreve tools/catalogo/produtos.json e as imagens dos combos. Uso: python3 montar_fim_de_ano.py <raiz do repo>"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

R = sys.argv[1]
M = "mockups/"
def P(id, marca, nome, falado, desc, de, por, img, qtd, sabores=None):
    d = {"id": id, "marca": marca, "nome": nome, "falado": falado, "desc": desc, "de": de, "preco": por, "img": img, "qtd": qtd}
    if sabores is not None: d["sabores"] = sabores
    return d

cats = [
 {"id": "creatina", "titulo": "Creatina e hipercalórico", "sabores": False,
  "texto": "Creatina pura Byopure de 345 g e hipercalórico de 3 kg.", "itens": [
  P("byopure-creatina-pura-345g", "Byopure", "CREATINA PURA 345G", "Creatina 345g Byopure", "Monohidratada · 345 g", "110,00", "69,90", M+"creatina-345g-byopure.png", 7),
  P("dowmith-mammut-mass-3kg", "Dowmith", "MAMMUT MASS GAINER 3KG", "Mammut Mass 3kg Dowmith", "Hipercalórico · 3 kg", "114,90", "79,90", M+"mammut.png", 7),
 ]},
 {"id": "pre-treino", "titulo": "Pré-treino e energia", "sabores": True,
  "texto": "Pré-treinos com e sem cafeína e cafeína em cápsula.", "itens": [
  P("byopure-crazyness-pre-200g", "Byopure", "PRÉ-TREINO CRAZYNESS 200G", "Pré-treino Crazyness 200g Byopure", "Shadow Elixir ou Sweet Blood", "98,00", "64,90", M+"crazyness-pre-treino.png", 8),
  P("byopure-crazybull-pre-300g", "Byopure", "PRÉ-TREINO CRAZYBULL 300G", "Pré-treino Crazybull 300g Byopure", "Pré-treino · 300 g", "95,00", "64,90", M+"crazybull-pre-treino.png", 7),
  P("byopure-byo-blast-150g", "Byopure", "BYO BLAST 150G", "Byo Blast 150g Byopure", "Pré-treino · 150 g", "80,00", "54,90", M+"byoblast-pre-treino.png", 9),
  P("nutra-gold-blast-night-300g", "Nutra Gold", "BLAST NIGHT 300G", "Blast Night 300g Nutra Gold", "Pré-treino noturno · 300 g", "85,00", "39,90", M+"blast-night-pre-treino.png", 1),
  P("byopure-cafeina-60cps", "Byopure", "CAFEÍNA 60 CÁPSULAS", "Cafeína 60 cáps Byopure", "200 mg por cápsula", "33,90", "19,90", M+"caffeina-byopure.png", 11, False),
 ]},
 {"id": "cafe", "titulo": "Café funcional", "sabores": True,
  "texto": "Cafés funcionais para começar o dia ou trocar o pré-treino.", "itens": [
  P("byopure-byocoffe-300g", "Byopure", "BYOCOFFEE 300G", "ByoCoffee Byopure 300g", "Café funcional · 300 g", "149,90", "89,99", M+"byocoffe-byopure.png", 5),
  P("caffeine-army-super-coffee-220g", "Caffeine Army", "SUPER COFFEE", "Super Coffee Caffeine Army", "Lata · tamanho e sabor no WhatsApp", "149,90", "129,90", M+"supercoffe-220g.png", 4),
 ]},
 {"id": "termogenicos", "titulo": "Termogênicos", "sabores": False,
  "texto": "Termogênicos em cápsula e em pó.", "itens": [
  P("byopure-crazyness-lipo-z-60cps", "Byopure", "CRAZYNESS LIPO Z 60 CÁPSULAS", "Lipo Z Crazyness 60 cápsulas", "Termogênico · 60 cápsulas", "89,00", "49,90", M+"lipo-z.png", 12),
  P("byopure-byo-hot-60cps", "Byopure", "BYO HOT 60 CÁPSULAS", "Byo Hot 60 cáps Byopure", "Termogênico · 60 cápsulas", "79,00", "49,90", M+"byohot.png", 4),
  P("byopure-byo-sek-300g", "Byopure", "BYO SEK 300G", "Byo Sek 300g Byopure", "Em pó · laranja ou limão com hibisco", "79,00", "49,90", M+"byosek.png", 1, True),
  P("nyer-nutrition-brutal-termogenico", "Nyer Nutrition", "BRUTAL TERMOGÊNICO", "Brutal Termogênico Nyer", "Termogênico em cápsulas", "69,90", "39,90", "nyer-brutal.jpg", 2),
 ]},
 {"id": "aminoacidos", "titulo": "Aminoácidos e carboidratos", "sabores": True,
  "texto": "Beta-alanina, arginina, hidratação e carboidratos para o treino.", "itens": [
  P("byopure-byo-hidrat-720g", "Byopure", "BYO HIDRAT 720G", "Byo Hidrat 720g Byopure", "Hidratante em pó · 720 g", "65,00", "49,90", M+"byohidrat.png", 5),
  P("byopure-beta-alanina-150g", "Byopure", "BETA ALANINA 150G", "Beta Alanina 150g Byopure", "Em pó · 150 g", "65,00", "49,90", M+"beta-alanina.png", 4, False),
  P("byopure-palatinose-300g", "Byopure", "PALATINOSE 300G", "Palatinose 300g Byopure", "Carboidrato · 300 g", "69,00", "29,90", M+"palatinose.png", 2, False),
  P("byopure-arginina-150g", "Byopure", "ARGININA 150G", "Arginina 150g Byopure", "100% pura · 150 g", "59,00", "29,90", M+"arginina.png", 1, False),
  P("newnutrition-maltodextrina-1kg", "New Nutrition", "MALTODEXTRINA 1KG", "Maltodextrina 1kg New Nutrition", "Carboidrato · 1 kg", "45,00", "14,90", M+"malto-dextrina.png", 4),
  P("body-action-dextrose-1kg", "Body Action", "DEXTROSE 1KG", "Dextrose 1kg Body Action", "Carboidrato · 1 kg", "45,00", "14,90", M+"dextrose.png", 1),
 ]},
 {"id": "vitaminas", "titulo": "Vitaminas e saúde", "sabores": False,
  "texto": "Vitaminas a R$ 15 cada, minerais, fibra e ômega 3.", "itens": [
  P("dowmith-omega-3-concentrado", "Dowmith", "ÔMEGA 3 CONCENTRADO", "Ômega 3 Concentrado Dowmith", "Cápsulas", "129,00", "109,90", M+"omega-3-dowmith.png", 1),
  P("byopure-magnesio-inositol", "Body Action", "MAGNÉSIO INOSITOL", "Magnésio Inositol", "Em pó · sabor no WhatsApp", "99,00", "79,90", M+"magnesio-inositol-bodyaction.jpg", 2),
  P("nutrition-nac-60cps", "Nutrition", "NAC 600 60 CÁPSULAS", "NAC 600 60 cáps Nutrition", "60 cápsulas", "45,00", "15,00", M+"nac.png", 1),
  P("byopure-tetra-magnesio-60cps", "Byopure", "TETRA MAGNÉSIO 60 CÁPSULAS", "Tetra Magnésio 60 cáps Byopure", "4 formas de magnésio", "69,00", "15,00", M+"tetra-magnesio-byopure.png", 2),
  P("newnutrition-psyllium-216g", "New Nutrition", "PSYLLIUM 216G", "Psyllium 216g New Nutrition", "Fibra · 216 g", "59,00", "19,90", M+"psyllium.png", 3),
  P("nutra-gold-melatonina-30ml", "Nutra Gold", "MELATONINA 30ML", "Melatonina 30ml Nutra Gold", "Gotas · 30 ml", "45,00", "15,00", M+"melatonina-nutragold.png", 3),
  P("byopure-byovit-60cps", "Byopure", "BYOVIT 60 CÁPSULAS", "Byovit 60 cáps Byopure", "Multivitamínico", "44,90", "15,00", M+"byovit.png", 2),
  P("byopure-vitamina-c-60cps", "Byopure", "VITAMINA C 60 CÁPSULAS", "Vitamina C 60 cáps Byopure", "60 cápsulas", "39,00", "15,00", M+"vitamina-c-byopure.png", 1),
  P("byopure-vitamina-d-60cps", "Byopure", "VITAMINA D 60 CÁPSULAS", "Vitamina D 60 cáps Byopure", "60 cápsulas", "39,00", "15,00", M+"vitamina-d-byopure.png", 1),
  P("byopure-salt-caps-60cps", "Byopure", "SALT CAPS 60 CÁPSULAS", "Salt Caps 60 cáps Byopure", "Repositor de sais", "39,20", "15,00", M+"salt-caps.png", 1),
  dict(P("vitaminas-variadas", "Várias marcas", "MAIS VITAMINAS, CADA UMA", "Vitamina avulsa", "B Complex, Multivitamínico Dux, Ferro + Ácido Fólico, Própolis, Multi-Magnésio ou Triple Melatonin. Diga qual no pedido.", "", "15,00", M+"b-complex.png", 12), img2=M+"propolis.png", pede=True),
 ]},
 {"id": "geis", "titulo": "Géis, sachês e doses", "sabores": True,
  "texto": "Géis de carboidrato, sachês e repositores para levar no treino ou na prova.", "itens": [
  P("byopure-saches", "Byopure", "SACHÊS BYOPURE", "Sachê Byopure (dose única)", "Whey, Byohydro, Byobeef ou ByoCoffee · dose única", "", "7,00", M+"saches-byopure.png", 50),
  P("z2-gel-z2-40g", "Z2", "GEL Z2 40G", "Gel Z2 40g", "Tropical, Pitaya, Freezin' Cola ou Pink Lemonade", "11,00", "5,00", M+"gel-z2.png", 60),
  P("dobro-carbs-gel", "Dobro", "CARBS GEL", "Carbs Gel Dobro", "Gel de carboidrato", "9,80", "3,90", M+"carbs-neutro-fresh.png", 30),
  P("probiotica-carb-up-gel-black", "Probiótica", "CARB UP GEL BLACK", "Carb Up Gel Black Probiótica", "Gel de carboidrato", "5,80", "2,90", M+"carbup.png", 20),
  P("sudract-energy-pro-gel", "Sudract", "ENERGY PRO GEL OU CARBO GEL", "Energy Pro Gel ou Carbo Gel Sudract", "Gel de carboidrato", "5,20", "2,90", "sudract-energy-gel.jpg", 8),
  P("sudract-hydramaxi-sache", "Sudract", "HYDRAMAXI SACHÊ", "Hydramaxi Sachê Sudract", "Repositor de sais · sachê", "3,50", "2,90", "sudract-hydramaxi.jpg", 25),
 ]},
 {"id": "acessorios", "titulo": "Camiseta e coqueteleira", "sabores": False,
  "texto": "Nas compras acima de R$ 99, a camiseta sai por R$ 19,90 e a coqueteleira por R$ 4,90.", "itens": [
  P("nf-suplementos-camiseta-dry-fit-nf", "NF Suplementos", "CAMISETA DRY FIT NF", "Camiseta Dry Fit NF", "Tecido dry fit · tamanho no WhatsApp", "29,90", "29,90", M+"camiseta-nf.png", 14),
  P("nf-suplementos-coqueteleira-nf", "NF Suplementos", "COQUETELEIRA NF", "Coqueteleira NF", "Coqueteleira oficial da NF", "15,00", "15,00", M+"coqueteleira-nf.png", 5),
 ]},
]
# Nathan (23/12): compras acima de R$ 99 liberam camiseta a 19,90 e coqueteleira a 4,90 (o carrinho troca o preco sozinho)
ACIMA = {"min": "99,00", "itens": {"nf-suplementos-camiseta-dry-fit-nf": "19,90", "nf-suplementos-coqueteleira-nf": "4,90"}}
for c in cats:
    for i in c["itens"]:
        if i["id"] in ACIMA["itens"]: i["acima"] = ACIMA["itens"][i["id"]]

POR = {i["id"]: i for c in cats for i in c["itens"]}
if os.path.exists(os.path.join(R, "catalogo", "mockups", "sache-foto.png")): POR["byopure-saches"]["img"] = M + "sache-foto.png"

def C(id, nome, falado, itens, por, img_ids, sabores=True, fixo=False):
    """itens: [(id, quantidade)]; o 'de' e a soma dos precos normais (sache sem preco normal: R$ 7,00)"""
    def cent(s): return round(float(s.replace(".", "").replace(",", ".")) * 100)
    de = sum(cent(POR[i]["de"] or POR[i]["preco"]) * q for i, q in itens)
    soma_por = sum(cent(POR[i].get("acima") or POR[i]["preco"]) * q for i, q in itens)
    # Nathan (13/12): o combo custa a SOMA dos precos de oferta (sem desconto extra; sache cobrado a R$ 7,00, nada de brinde)
    if not fixo: por = "%d,%02d" % (soma_por // 100, soma_por % 100)
    desc = " + ".join(("%dx " % q if q > 1 else "") + POR[i]["falado"] for i, q in itens)
    curto = " + ".join(("%dx " % q if q > 1 else "") + POR[i]["falado"].replace(" (dose única)", "") for i, q in itens)
    return {"id": id, "marca": "Combo", "nome": nome, "falado": falado + " (" + curto + ")", "desc": desc, "de": "%d,%02d" % (de // 100, de % 100),
            "preco": por, "img": M + "combo-" + id + ("-foto.jpg" if os.path.exists(os.path.join(R, "catalogo", "mockups", "combo-" + id + "-foto.jpg")) else ".png"), "itens": itens, "_imgs": img_ids, "sabores": sabores}

combos = [
 # pre a 54,90 e termogenico a 44,90 junto com creatina: precos ja aprovados em 17/12
 C("creatina-pre", "CREATINA + PRÉ-TREINO", "Combo Creatina + Pré-treino", [("byopure-creatina-pura-345g", 1), ("byopure-crazybull-pre-300g", 1)], "124,80", [], True, True),
 C("creatina-termo", "CREATINA + LIPO Z", "Combo Creatina + Lipo Z", [("byopure-creatina-pura-345g", 1), ("byopure-crazyness-lipo-z-60cps", 1)], "114,80", [], False, True),
 C("energia", "KIT ENERGIA", "Combo Kit Energia", [("byopure-crazybull-pre-300g", 1), ("byopure-cafeina-60cps", 1), ("z2-gel-z2-40g", 2)], "109,90", ["byopure-crazybull-pre-300g", "byopure-cafeina-60cps", "z2-gel-z2-40g"]),
 C("massa", "KIT MASSA", "Combo Kit Massa", [("dowmith-mammut-mass-3kg", 1), ("newnutrition-maltodextrina-1kg", 1), ("nf-suplementos-coqueteleira-nf", 1)], "99,90", ["dowmith-mammut-mass-3kg", "newnutrition-maltodextrina-1kg", "nf-suplementos-coqueteleira-nf"]),
 C("corrida", "KIT PROVA E CORRIDA", "Combo Kit Prova e Corrida", [("z2-gel-z2-40g", 3), ("dobro-carbs-gel", 3), ("sudract-hydramaxi-sache", 4), ("byopure-salt-caps-60cps", 1)], "59,90", ["z2-gel-z2-40g", "dobro-carbs-gel", "sudract-hydramaxi-sache", "byopure-salt-caps-60cps"]),
 C("vitaminas", "KIT VITAMINAS", "Combo Kit Vitaminas", [("byopure-byovit-60cps", 1), ("byopure-vitamina-c-60cps", 1), ("byopure-vitamina-d-60cps", 1)], "54,90", ["byopure-byovit-60cps", "byopure-vitamina-c-60cps", "byopure-vitamina-d-60cps"], False),
 C("lipo-z-saches", "LIPO Z + 3 SACHÊS", "Combo Lipo Z + 3 sachês", [("byopure-crazyness-lipo-z-60cps", 1), ("byopure-saches", 3)], "69,90", ["byopure-crazyness-lipo-z-60cps", "byopure-saches"]),
]

# Ofertas relampago (Nathan, 17/12): pra girar o que parou. 'de' = soma do preco de oferta avulso de hoje.
def R_(id, nome, falado, desc, de, por, img, img2=None, sab=False):
    d = {"id": id, "marca": "Oferta relâmpago", "nome": nome, "falado": falado, "desc": desc, "de": de, "preco": por, "img": img, "sabores": sab}
    if img2: d["img2"] = img2
    return d
relampago = [
 R_("rel-2-pre", "2 PRÉ-TREINOS", "Oferta 2 pré-treinos por R$ 99,90", "Escolha 2: Crazybull 300g, Crazyness 200g ou Byo Blast 150g. Pode misturar, diga quais no pedido.", "129,80", "99,90", M+"crazybull-pre-treino.png", M+"crazyness-pre-treino.png", True),
 R_("rel-2-termo", "2 TERMOGÊNICOS", "Oferta 2 termogênicos por R$ 89,90", "Escolha 2: Lipo Z ou Byo Hot, 60 cápsulas. Pode misturar, diga quais no pedido.", "99,80", "89,90", M+"lipo-z.png", M+"byohot.png"),
 R_("rel-10-carbs", "10 CARBS GEL DOBRO", "Oferta 10 Carbs Gel Dobro por R$ 29,90", "Gel de carboidrato. Pode misturar os sabores.", "39,00", "29,90", M+"carbs-neutro-fresh.png", None, True),
 R_("rel-5-saches", "5 SACHÊS BYOPURE", "Oferta 5 sachês Byopure por R$ 25", "Whey, Byohydro, Byobeef ou ByoCoffee, dose única. Pode misturar.", "35,00", "25,00", M+"rel-5-saches.png", None, True),
]
# Mammut 79,90 entra como o proprio produto (mesmo id do card da categoria: o carrinho soma os dois juntos)
relampago.insert(2, dict(POR["dowmith-mammut-mass-3kg"], marca="Oferta relâmpago"))
relampago.insert(3, dict(POR["z2-gel-z2-40g"], marca="Oferta relâmpago", sabores=True))
relampago += [dict(POR[i], marca="Oferta relâmpago") for i in ["nf-suplementos-camiseta-dry-fit-nf", "nf-suplementos-coqueteleira-nf"]]

# ---------- imagens ----------
MK = os.path.join(R, "catalogo", "mockups")
def fonte(t):
    for f in ["/System/Library/Fonts/Supplemental/Arial Black.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"]:
        if os.path.exists(f): return ImageFont.truetype(f, t)
    return ImageFont.load_default()
# card dos saches (sem foto: texto, para nao mostrar um produto que nao e)
s = Image.new("RGB", (600, 600), (241, 241, 238)); d = ImageDraw.Draw(s)
d.rounded_rectangle((90, 120, 510, 480), 40, fill=(17, 17, 17))
for y, txt, tam, cor in [(170, "SACHÊS", 74, (182, 255, 26)), (260, "BYOPURE", 60, (255, 255, 255)), (350, "Whey · Byohydro", 30, (210, 210, 210)), (395, "Byobeef · ByoCoffee", 30, (210, 210, 210))]:
    f = fonte(tam); w = d.textlength(txt, font=f); d.text(((600 - w) / 2, y), txt, font=f, fill=cor)
s.save(os.path.join(MK, "saches-byopure.png"))

def abre(rel):
    im = Image.open(os.path.join(R, "catalogo", rel)).convert("RGBA")
    # fundo branco/claro vira transparente para nao formar caixas
    px = im.load()
    for x in range(im.width):
        for y in range(im.height):
            r, g, b, a = px[x, y]
            if r > 238 and g > 238 and b > 238: px[x, y] = (255, 255, 255, 0)
    bb = im.getbbox(); return im.crop(bb) if bb else im
for c in combos:
    if c["img"].endswith("-foto.jpg"):   # foto de estudio do Codex (13/12): nao monta o recorte
        del c["_imgs"]; continue
    imgs = [abre(POR[i]["img"]) for i in c["_imgs"] if i != "byopure-saches" or os.path.exists(os.path.join(MK, "sache-foto.png"))]
    if not imgs: imgs = [abre("mockups/saches-byopure.png")]
    W, H = 900, 900; tela = Image.new("RGBA", (W, H), (241, 241, 238, 255))
    alvo = H * (0.66 if len(imgs) == 1 else 0.56)
    alts = []
    for im in imgs:
        k = min(alvo / im.height, (W * 0.55) / im.width); alts.append(im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS))
    sob = lambda: int(min(a.width for a in alts) * 0.10)
    total = sum(a.width for a in alts) - sob() * (len(alts) - 1)
    if total > W * 0.94:
        f = W * 0.94 / total
        alts = [a.resize((max(1, int(a.width * f)), max(1, int(a.height * f))), Image.LANCZOS) for a in alts]
        total = sum(a.width for a in alts) - sob() * (len(alts) - 1)
    x = (W - total) // 2
    for i, a in enumerate(alts):
        y = (H - a.height) // 2 + (24 if i % 2 else 0)
        tela.alpha_composite(a, (x, y)); x += a.width - sob()
    tela.convert("RGB").save(os.path.join(MK, "combo-" + c["id"] + ".png"), optimize=True)
    del c["_imgs"]

# banners do topo (Nathan, 23/12: "tipo de site com banner")
BANNERS = [
 {"img": M+"banner-nf.jpg", "selo": "Compras acima de R$ 99", "t": "Camiseta NF por", "p": "19,90", "sub": "e coqueteleira NF por <b>R$ 4,90</b>. O desconto entra sozinho no pedido.", "href": "#relampago", "cta": "Montar meu pedido"},
 {"img": M+"banner-pre.jpg", "selo": "Leve 2, pode misturar", "t": "2 pré-treinos por", "p": "99,90", "sub": "Crazybull, Crazyness ou Byo Blast. Já libera a camiseta por R$ 19,90.", "href": "#pre-treino", "cta": "Ver pré-treinos"},
 {"img": M+"banner-vit.jpg", "selo": "Até 78% de desconto", "t": "Vitaminas por", "p": "15,00", "sub": "Cada uma. Byovit, vitamina C, vitamina D, tetra magnésio, melatonina e mais.", "href": "#vitaminas", "cta": "Ver vitaminas"},
 {"img": M+"banner-termo.jpg", "selo": "Lipo Z, Byo Hot e Brutal", "t": "Termogênico a partir de", "p": "39,90", "sub": "Ou leve 2 (Lipo Z ou Byo Hot) por <b>R$ 89,90</b>.", "href": "#termogenicos", "cta": "Ver termogênicos"},
 {"img": M+"banner-geis.jpg", "selo": "Pra treino e prova", "t": "Gel Z2 por", "p": "5,00", "sub": "Carbs Gel Dobro por <b>R$ 3,90</b> e Carb Up por <b>R$ 2,90</b>.", "href": "#geis", "cta": "Ver géis"},
]
dados = {"_leia": "Fonte unica do catalogo. FIM DE ANO 2026 (13/12): so o estoque contado em 22/12, 'de' = preco normal, 'preco' = preco da oferta, 'qtd' = estoque (ate 3 mostra 'Ultimas unidades'). Mudou? Edite aqui e rode: python3 tools/gerar_catalogo.py && python3 tools/gerar_seo.py. NUNCA escrever que a loja vai fechar (pedido do Nathan).",
         "ofertas": {"titulo": "Ofertas de fim de ano", "texto": "Loja toda em oferta. Aproveite para virar o ano com suplemento de melhor custo-benefício.",
                     "combos_titulo": "Combos de fim de ano", "combos_texto": "Arraste para o lado e veja todos. O valor cheio de cada item e o preço do combo.",
                     "combos": combos,
                     "relampago_titulo": "Ofertas relâmpago", "relampago_texto": "Os menores preços da loja. Enquanto durar o estoque.", "relampago": relampago,
                     "produtos": ["byopure-creatina-pura-345g", "byopure-byo-blast-150g", "byopure-cafeina-60cps", "byopure-byocoffe-300g", "newnutrition-maltodextrina-1kg", "newnutrition-psyllium-216g"],
                     "acima": ACIMA, "banners": BANNERS},
         "categorias": cats}
json.dump(dados, open(os.path.join(R, "tools/catalogo/produtos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok", sum(len(c["itens"]) for c in cats), "produtos,", len(combos), "combos")
for c in combos: print("  ", c["nome"], "de", c["de"], "por", c["preco"])
