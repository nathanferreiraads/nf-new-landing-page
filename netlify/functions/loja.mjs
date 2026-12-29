// NF Suplementos · /api/loja, o que a página lê, e /api/catalogo, o que a Lia lê (26 e 28/12/2026)
// O que a loja tem (tem ou não tem; nunca quantidade nem custo), o preço e as regras de entrega. SÓ LEITURA desde 28/12/2026: o pedido do site vai
// para o WhatsApp e não entra no NF Finance (Nathan). Lá entra a venda, lançada no Caixa depois de entregue, com o valor cobrado.
// A chave do ERP fica só aqui. Sem as variáveis, responde 503 e a página segue com o retrato embutido.
import { createHash, timingSafeEqual } from "node:crypto";
import { crm, nomeDoItem, qualEmpresa, resp, rpc } from "../lib/estoque.mjs";
import SABE from "../lib/conhecimento.mjs";
import { comoEscreve } from "../lib/busca.mjs";
import { avisoDoItem } from "../lib/aviso.mjs";
import TABELAS from "../lib/tabelas.mjs";

// /api/catalogo: o contrato do NF CRM (nf-skills, nf-crm-nf/references/ligacao-loja.md, 4.2). Um item por sabor; o código é o que se digita no
// Caixa. Leva quantas unidades há, para o CRM recusar pedido acima do estoque, e por isso a porta tem senha (NF_LIA_CHAVE) e não fica guardada na borda.
// Nunca leva custo. A foto é JPG, porque o WhatsApp não mostra webp; a tabela nutricional vai em foto e em texto (tools/gerar_tabelas.mjs). Todo produto,
// até o zerado, leva o que faz (descricao) e as palavras com que o cliente pede (busca): lib/conhecimento.mjs e lib/busca.mjs.
// O preço de promoção vem do NF Finance e só ela recebe: a página segue com o do cadastro (Nathan, 28/12: o desconto é na venda)
// o sachê é a mesma fórmula do pote: usa a tabela dele
const TABELA_DO_POTE = { "ByoBeef maracujá": "byopure-byobeef", "Whey 2W chocolate branco": "byopure-whey-2w-isolado-conc", ByoCoffee: "byopure-byocoffe-300g", ByoHydro: "byopure-byohydro-isolado-hidro" };
function paraLia(grupos, site) {
  const usados = new Set();
  return { versao: 1, produtos: grupos.flatMap((x) => x.itens.map((i) => {
    const codigo = i.codigo && !usados.has(i.codigo) ? i.codigo : "ID-" + String(i.id).slice(0, 8); usados.add(codigo);
    const pote = x.slug === "byopure-saches" && TABELA_DO_POTE[i.sabor], tab = pote || x.slug;
    const [busca, texto] = SABE[x.slug + "|" + i.sabor] || SABE[x.slug] || [];
    return { codigo, nome: nomeDoItem(x, i), marca: x.marca || undefined, unidade: "un", preco: i.preco, preco_promocional: i.promo ?? undefined, disponivel: !!i.tem, estoque: i.qtd ?? undefined,
      descricao: (texto || x.descricao || "").slice(0, 500) || undefined, busca: comoEscreve(nomeDoItem(x, i), busca || x.categoria) || undefined,
      foto: x.foto && !x.sem_pagina ? `${site}/catalogo/i/${x.slug}-w.jpg` : undefined, tabela: TABELAS[tab] ? `${site}/catalogo/t/${tab}.jpg` : undefined, tabela_texto: TABELAS[tab] && (pote ? "Tabela do pote, a mesma fórmula do sachê. " : "") + TABELAS[tab],
      aviso: avisoDoItem(i) };
  })) };
}
const NA_BORDA = { "Cache-Control": "public, max-age=0, must-revalidate", "Netlify-CDN-Cache-Control": "public, s-maxage=20, stale-while-revalidate=40" };

const SO_DELA = { "Cache-Control": "private, no-store", "Netlify-CDN-Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const soma = (s) => createHash("sha256").update(String(s)).digest();

export default async (req) => {
  if (req.method !== "GET") return resp(405, { recado: "método não aceito" }, { Allow: "GET" });
  const daLia = new URL(req.url).pathname === "/api/catalogo", chave = process.env.NF_LIA_CHAVE;
  if (daLia && !chave) return resp(503, { recado: "a porta da Lia está desligada" }, SO_DELA);
  if (daLia && !timingSafeEqual(soma(req.headers.get("authorization") || ""), soma("Bearer " + chave))) return resp(401, { recado: "senha errada" }, SO_DELA);
  const empresa = await qualEmpresa(); if (!empresa) return resp(503, { recado: "loja sem ligação com o estoque" });
  try {
    const url = new URL(req.url);
    if (daLia) { const c = await rpc("rpc/nf_catalogo_lia", { p_company: empresa }); return c.ok && Array.isArray(c.j) ? resp(200, paraLia(c.j, url.origin), SO_DELA) : resp(503, { recado: "estoque fora do ar" }); }
    const [c, k] = await Promise.all([rpc("rpc/nf_catalogo", { p_company: empresa }), rpc(`nf_config?company_id=eq.${encodeURIComponent(empresa)}&select=frete_gratis_acima,taxa_entrega,entregas,feriados`)]);
    if (!c.ok || !Array.isArray(c.j) || !k.ok) return resp(503, { recado: "estoque fora do ar" });
    const g = k.j?.[0] || {}, cent = (v) => (v == null ? null : Math.round(Number(v) * 100));
    return resp(200, { produtos: Object.fromEntries(c.j.map((x) => [x.slug, { tem: !!x.tem, itens: x.itens.map(({ id, sabor, preco, tem, vence_em }) => ({ id, sabor, preco, tem: !!tem, vence_em })) }])), config: { gratisAcima: cent(g.frete_gratis_acima) ?? 5000, taxa: cent(g.taxa_entrega), entregas: g.entregas || [], feriados: g.feriados || [], ...(crm() ? { avisa: true } : {}) } },
      NA_BORDA);
  } catch { return resp(503, { recado: "estoque fora do ar" }); }
};
// freio da borda da Netlify, por endereço
export const config = { path: ["/api/loja", "/api/catalogo"], rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] } };
