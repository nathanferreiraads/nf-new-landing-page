#!/usr/bin/env python3
"""Junta as fichas de rotulo (pesquisa fora do repositorio) em tools/catalogo/fichas.json. Uso: python3 tools/montar_fichas.py <pasta>
So entra o que tem fonte. Observacao interna nao vai para a pagina."""
import json, os, re, sys, glob
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = sys.argv[1]
def limpo(s): return re.sub(r"\s+", " ", (s or "").replace("—", ",").replace("–", "-")).strip()
# pagina do fabricante com frase truncada ou recado interno: aqui vai a frase limpa, so com o que o rotulo diz
USO = {"byopure-crazybull-pre-300g": "Diluir em água e tomar antes do treino.", "byopure-crazyness-lipo-z-60cps": "", "byopure-magnesio-inositol": "Dissolver em água ou suco frio e tomar à noite, 30 a 60 minutos antes de dormir.",
       "byopure-coenzyme-q10-60cps": "1 cápsula junto de uma refeição.", "byopure-arginina-150g": "Diluir a porção em água ou suco. Pode ser tomada antes do treino.", "nutra-gold-melatonina-30ml": "1 gota embaixo da língua, 30 minutos antes de dormir."}
# prova fraca: Dark Pump (uma fonte diz 200 mg de cafeina, outra 400). Conferir no pote. O Carb Up saiu daqui em 29/12/2026: a frente do sache e a pagina oficial confirmam a tabela.
FORA = {"nyer-nutrition-dark-pump-pre-treino"}
# o que o fabricante diz no site dele, escrito para o cliente ler (a pagina dizia "O FAQ do site responde que...")
ALERG = {"dowmith-omega-3-concentrado": "Contém glúten.", "dux-nutrition-omega-3-fish-oil": "Contém glúten e pode conter traços de leite, segundo o fabricante.",
         "dux-nutrition-whey-dux": "Contém lactose. Segundo o fabricante, os sabores Cookies, Butter Cookies e Banoffee têm trigo, e os outros podem ter traços de glúten."}
def vd(t):
    """a coluna %VD do rotulo, quando o fabricante publica"""
    v = limpo(str(t[2])) if len(t) > 2 and t[2] not in (None, "") else ""
    return (v if v.endswith("%") else v + "%") if re.fullmatch(r"<? ?[\d.,]+ ?%?", v) else ""
# %VD das fichas conferidas em 15/12: so entra quando o nutriente E a quantidade sao iguais aos do rotulo conferido
EMP = os.path.expanduser("~/nf-produtos/emporio-caparao/fichas/pesquisa/"); VD = {}
for f in glob.glob(EMP + "saida-[A-F].jsonl"):
    for l in open(f, encoding="utf-8"):
        try: x = json.loads(l)
        except ValueError: continue
        for t in x.get("tabela") or []:
            if len(t) > 2 and vd(t): VD[(limpo(x.get("produto")), limpo(t[0]).lower(), limpo(t[1]).replace(" ", ""))] = vd(t)
def com_vd(titulo, tab):
    nome = max((k[0] for k in VD if titulo.startswith(k[0])), key=len, default=titulo)   # o titulo do documento pode trazer " (Byopure)" no fim
    return [[a, b] + ([VD[(nome, a.lower(), b.replace(" ", ""))]] if (nome, a.lower(), b.replace(" ", "")) in VD else []) for a, b in tab]
ERRO_VD = {("byopure-salt-caps-60cps", "Magnésio")}   # o rotulo diz 1% para 80 mg: erro de impressao, fica sem
def sabor(s): s = limpo(s); return "" if re.search(r"arte única|igual|sem sabor", s) else re.sub(r" \(.*?\)", "", s)
F = {}
for i, x in json.load(open(P + "/conferidas.json", encoding="utf-8")).items():
    m = re.match(r"(.*?)\.? *Porções por embalagem: *(?:cerca de )?([\d.,]+)", x["porcao"] or ""); al = [r[len("- Alergênicos: "):] for r in x["resto"] if r.startswith("- Alergênicos: ")]
    F[i] = dict(o_que_e=limpo(x["o_que_e"]), porcao=limpo(m[1] if m else x["porcao"]), doses=m[2] if m else "", tabela=com_vd(limpo(x["titulo"]), x["tabela"][1:]), uso=limpo(x["uso"]), diferenciais=[], alergenicos=limpo(al[0] if al else ""), oficial=not x["revendedora"], sabor="", lido="15/12/2026")
for f in sorted(glob.glob(P + "/saida-*.jsonl")):
    for l in open(f, encoding="utf-8"):
        if not l.strip(): continue
        x = json.loads(l)
        if not x.get("achou") or x["id"] in FORA: continue
        uso = USO.get(x["id"], x.get("modo_de_uso") or "")
        if re.search(r"\bsite\b|\bFAQ\b", uso): uso = re.sub(r"[^.]*\b(site|FAQ)\b[^.]*\.?", "", uso).strip()
        d = re.sub(r"[^\d]", "", str(x.get("porcoes_por_embalagem") or "")) if re.fullmatch(r"(cerca de )?\d+", str(x.get("porcoes_por_embalagem") or "")) else ""
        F[x["id"]] = dict(o_que_e=limpo(x["o_que_e"]), porcao=limpo(x["porcao"]), doses=d, tabela=[[limpo(str(t[0])), limpo(str(t[1]))] + ([vd(t)] if vd(t) and (x["id"], t[0]) not in ERRO_VD else []) for t in x["tabela"]], uso=limpo(uso), diferenciais=[limpo(y) for y in x.get("diferenciais") or []], alergenicos=ALERG.get(x["id"]) or limpo(x.get("alergenicos")), oficial=bool(x.get("fonte_oficial")), sabor=sabor(x.get("tabela_do_sabor")), lido=x.get("lido") or "26/12/2026")
# o mesmo produto com formula diferente por sabor: a tabela fica de UM sabor, com o aviso embaixo
F["z2-gel-z2-40g"].update(sabor="Freezing Cola (com cafeína)", uso="Pelo rótulo do Freezing Cola: 1 sachê por dia, 1 hora antes da atividade física, ou conforme orientação profissional. Para maiores de 19 anos.", nota="Cafeína e sódio mudam de um sabor para outro.",
    tabela=[["Valor energético", "100 kcal"], ["Carboidratos", "25 g"], ["Açúcares totais", "13 g"], ["Açúcares adicionados", "13 g"], ["Sódio", "300 mg"], ["Taurina", "500 mg"], ["Cafeína", "200 mg"]])
F["z2-saltz-sache-15g"].update(sabor="Saltz 500 frutas vermelhas", nota="O Saltz 1000 tem 1000 mg de sódio.", tabela=[["Valor energético", "48 kcal"], ["Carboidratos", "12 g"], ["Açúcares totais", "9,3 g"], ["Sódio", "500 mg"], ["Magnésio", "80 mg"]])
for i in ("darkness-evora-pw-300g", "venom-labs-colageno-venom"):   # a arte do fabricante se contradiz nos outros numeros
    if i in F: F[i]["parcial"] = True
json.dump(dict(sorted(F.items())), open(os.path.join(R, "tools/catalogo/fichas.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok: %d fichas" % len(F))
for i, x in F.items():
    if len(sys.argv) > 2: print(i, "|", x["porcao"], "|", x["doses"], "|", x["sabor"], "| USO:", x["uso"][:150])
