#!/usr/bin/env node
// NF Suplementos · gerar_tabelas.mjs (29/12/2026)
// A tabela nutricional em FOTO, para a Lia mandar no WhatsApp (Nathan: "enviar foto de tabela nutricional dos produtos"): catalogo/t/<id>.jpg
// e o mesmo conteúdo em texto, em netlify/lib/tabelas.mjs, para ela responder "quanto tem de lactose?" sem inventar.
// Rodar da raiz do site:  node tools/gerar_tabelas.mjs [id ...]      Só número da ficha (tools/catalogo/fichas.json), que veio do rótulo. Sem ficha, sem foto.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.HOME + "/nf-trabalho/nf-erp/app/package.json")("playwright");
const RAIZ = path.resolve(import.meta.dirname, ".."), ler = (p) => JSON.parse(fs.readFileSync(path.join(RAIZ, p), "utf8")), b64 = (p, m) => `data:${m};base64,` + fs.readFileSync(path.join(RAIZ, p)).toString("base64");
const F = ler("tools/catalogo/fichas.json"), FICHAS = F.produtos || F, PROD = Object.fromEntries(ler("tools/catalogo/produtos.json").categorias.flatMap((c) => c.itens.map((p) => [p.id, p])));
const SABORES = ler("tools/loja/estoque.json").produtos, muitos = (id) => (SABORES[id]?.itens || []).length > 1;
// rótulo escrito em CAIXA ALTA vira frase normal
const frase = (x) => (x === x.toUpperCase() ? x.toLowerCase().replace(/(^|[.:] )(.)/g, (_, a, b) => a + b.toUpperCase()) : x);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), so = process.argv.slice(2);
const FILHOS = /^(açúcares|gorduras? (saturada|trans|mono|poli)|lactose|polióis|epa|dha)/i, LOGO = b64("catalogo/logo-nf.png", "image/png");
export const TEM_TABELA = Object.keys(FICHAS).filter((id) => PROD[id] && FICHAS[id]?.tabela?.length);

function cartao(id) {
  const f = FICHAS[id], p = PROD[id], vd = f.tabela.some((l) => l.length > 2), col = /^[\d.,]+ ?(kg|g|mg|ml|mcg)/.exec(f.porcao)?.[0] || "Porção", foto = `catalogo/i/${id}-w.jpg`;
  const doses = /^\d+$/.test(f.doses || "") && +f.doses > 1 ? `<span>${f.doses} porções</span>` : "";
  const nota = [f.sabor ? muitos(id) ? `Tabela do sabor ${f.sabor.toLowerCase()}. Os outros podem mudar um pouco.` : `Sabor ${f.sabor.toLowerCase()}.` : "", f.nota || "", f.parcial ? "Aqui estão só os ingredientes confirmados. Os demais estão na embalagem." : ""].filter(Boolean).join(" ");
  const al = f.alergenicos && !/FAQ/.test(f.alergenicos) ? `<p class="al">${esc(frase(f.alergenicos).replace(/\.*$/, "."))}</p>` : "";
  return `<article id="${id}"><header><img class="lg" src="${LOGO}"><div><small>Tabela nutricional</small><h1>${esc(p.falado)}</h1></div>${fs.existsSync(path.join(RAIZ, foto)) ? `<img class="pr" src="${b64(foto, "image/jpeg")}">` : ""}</header>
<div class="po"><span>Porção de ${esc(f.porcao)}</span>${doses}</div>
<table><thead><tr><th></th><th>${esc(col)}</th>${vd ? "<th>%VD*</th>" : ""}</tr></thead><tbody>${f.tabela.map((l) => `<tr${FILHOS.test(l[0]) ? ' class="f"' : ""}><td>${esc(l[0])}</td><td>${esc(l[1])}</td>${vd ? `<td>${esc(l[2] || "")}</td>` : ""}</tr>`).join("")}</tbody></table>
${al}${nota ? `<p class="no">${esc(nota)}</p>` : ""}<footer>${vd ? "*Percentual de valores diários da porção. " : ""}${f.oficial ? "Dados do rótulo publicado pelo fabricante." : "Dados lidos da foto do rótulo."} Vale sempre o que está na embalagem.</footer></article>`;
}
const CSS = `*{box-sizing:border-box;margin:0}body{width:1080px;background:#fff;font-family:Archivo,Arial,sans-serif;color:#0A1033}article{width:1080px;background:#fff;padding-bottom:36px}
header{background:#0024FF;color:#fff;display:flex;align-items:center;gap:28px;padding:34px 40px;min-height:250px}header div{flex:1}.lg{width:104px;height:104px;border-radius:22px;align-self:flex-start}.pr{width:190px;height:190px;object-fit:contain;background:#fff;border-radius:24px;padding:10px}
small{display:inline-block;background:#FCFF02;color:#0A1033;font-size:30px;font-weight:700;padding:6px 16px;border-radius:10px;margin-bottom:14px}h1{font-size:46px;line-height:1.12;font-weight:800;text-wrap:balance}
.po{display:flex;gap:14px;padding:28px 40px 8px;font-size:32px;font-weight:600}.po span+span{white-space:nowrap;align-self:flex-start}.po span{background:#eef1ff;border-radius:12px;padding:8px 18px}
table{width:1000px;margin:14px 40px 0;border-collapse:collapse;font-size:var(--t,33px);font-variant-numeric:tabular-nums}th{font-size:28px;color:#4a5170;text-align:right;padding:8px 0;border-bottom:5px solid #0A1033}td{padding:var(--p,11px) 0;border-bottom:1.5px solid #d5d9ea}td+td,th+th{text-align:right;padding-left:24px;white-space:nowrap}td+td{font-weight:700}.f td:first-child{padding-left:34px;color:#4a5170}
.al{margin:26px 40px 0;font-size:31px;font-weight:800}.no{margin:16px 40px 0;font-size:28px;color:#333b5e}footer{margin:20px 40px 0;font-size:25px;line-height:1.35;color:#4a5170}`;
const lista = so.length ? so : TEM_TABELA, dir = path.join(RAIZ, "catalogo/t"); fs.mkdirSync(dir, { recursive: true });
const nav = await chromium.launch({ channel: "chrome", headless: true });
try {
  const pg = await nav.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  await pg.setContent(`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&display=swap"><style>${CSS}</style>${lista.map(cartao).join("")}`, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready); if (!(await pg.evaluate(() => document.fonts.check("800 40px Archivo")))) throw new Error("a fonte não carregou");
  const vaza = await pg.evaluate(() => [...document.querySelectorAll("article *")].filter((e) => e.getBoundingClientRect().right > 1081 || e.scrollWidth > e.clientWidth + 2 && e.tagName !== "SPAN" && e.clientWidth).map((e) => e.closest("article").id + ": " + e.tagName + " " + (e.textContent || "").slice(0, 40)));
  if (vaza.length) throw new Error("texto vazando: " + vaza.slice(0, 5).join(" | "));
  let kb = 0; for (const id of lista) { const a = await pg.locator(`article[id="${id}"]`).screenshot({ path: path.join(dir, id + ".jpg"), type: "jpeg", quality: 74 }); kb += a.length / 1024; }
  if (!so.length) {
    const texto = (id) => { const f = FICHAS[id]; return [`Porção de ${f.porcao}` + (/^\d+$/.test(f.doses || "") && +f.doses > 1 ? `, ${f.doses} porções` : ""), f.tabela.map((l) => l[0] + " " + l[1]).join("; "), f.sabor ? "Tabela do sabor " + f.sabor : "", f.nota || "", f.parcial ? "Só os ingredientes confirmados; os demais estão na embalagem" : "", f.alergenicos && !/FAQ/.test(f.alergenicos) ? frase(f.alergenicos) : ""].filter(Boolean).map((x) => x.replace(/\.+$/, "")).join(". ") + "."; };
    const L = lista.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(texto(id))},`), longa = lista.filter((id) => texto(id).length > 1500); if (longa.length) throw new Error("texto longo demais: " + longa);
    fs.writeFileSync(path.join(RAIZ, "netlify/lib/tabelas.mjs"), "// Gerado por tools/gerar_tabelas.mjs, a partir de tools/catalogo/fichas.json. Não editar à mão. A foto de cada uma está em catalogo/t/<id>.jpg\nexport default {\n" + L.join("\n") + "\n};\n");
    for (const a of fs.readdirSync(dir)) if (!lista.includes(a.replace(/\.jpg$/, ""))) console.log("sobrando em catalogo/t:", a);
  }
  console.log(`${lista.length} tabelas em catalogo/t, média ${Math.round(kb / lista.length)} KB`);
} finally { await nav.close(); }
