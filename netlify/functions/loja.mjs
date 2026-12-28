// NF Suplementos · /api/loja (26/12/2026)
// GET: o que a loja tem (tem ou não tem; nunca quantidade nem custo). POST: grava o pedido no ERP. O número fica só lá: o cliente não vê.
// A chave do ERP fica só aqui. Sem as variáveis, responde 503 e a página segue com o retrato embutido.
import { createHash } from "node:crypto"; // o endereço do aparelho vira um código sem volta: serve só para frear robô, nunca é guardado
const E = (n) => (globalThis.Netlify?.env?.get(n) ?? process.env[n] ?? "").trim();
const cab = { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff" };
const resp = (s, j, h = {}) => new Response(JSON.stringify(j), { status: s, headers: { ...cab, "Cache-Control": "no-store", ...h } });
async function rpc(caminho, corpo) {
  const r = await fetch(`${E("NF_ERP_URL").replace(/\/$/, "")}/rest/v1/${caminho}`, { method: corpo ? "POST" : "GET", signal: AbortSignal.timeout(8000),
    headers: { apikey: E("NF_ERP_CHAVE"), Authorization: `Bearer ${E("NF_ERP_CHAVE")}`, "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined });
  return { ok: r.ok, status: r.status, j: await r.json().catch(() => null) };
}
const vezes = new Map(); // freio simples por endereço e por assunto, a cada 10 minutos (vale por instância da função)
function passou(quem, max) { const t = Date.now(), v = (vezes.get(quem) || []).filter((x) => t - x < 6e5); if (vezes.size > 5000) for (const [k, l] of vezes) if (!l.some((x) => t - x < 6e5)) vezes.delete(k); vezes.set(quem, v); if (v.length >= max) return true; v.push(t); return false; }
const gente = (v) => txt(v, 60).replace(/[^\p{L}\p{M} .'-]/gu, "").replace(/\s+/g, " ").trim(); // nome é só letra: ele é lido pela equipe e pelo Claude do dono
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n);

// a loja do site e a primeira empresa, gravada pelo gatilho do banco (nf_abertura, que usuario nenhum le nem escreve).
// Enquanto ela nao existe, 503 e o site segue com o retrato.
let achada = "";
async function qualEmpresa() {
  if (E("NF_ERP_EMPRESA")) return E("NF_ERP_EMPRESA"); if (achada) return achada;
  try { const r = await rpc("nf_abertura?select=company_id&limit=1"); if (r.ok && Array.isArray(r.j) && r.j[0]?.company_id) achada = String(r.j[0].company_id); } catch { /* sem empresa ainda */ }
  return achada;
}

export default async (req, ctx) => {
  if (!E("NF_ERP_URL") || !E("NF_ERP_CHAVE")) return resp(503, { recado: "loja sem ligação com o estoque" });
  const empresa = await qualEmpresa(); if (!empresa) return resp(503, { recado: "loja sem ligação com o estoque" });
  if (req.method === "GET") {
    try {
      const [c, k] = await Promise.all([rpc("rpc/nf_catalogo", { p_company: empresa }), rpc(`nf_config?company_id=eq.${encodeURIComponent(empresa)}&select=frete_gratis_acima,taxa_entrega,entregas,feriados`)]);
      if (!c.ok || !Array.isArray(c.j) || !k.ok) return resp(503, { recado: "estoque fora do ar" });
      const g = k.j?.[0] || {}, cent = (v) => (v == null ? null : Math.round(Number(v) * 100));
      return resp(200, { produtos: Object.fromEntries(c.j.map((x) => [x.slug, { tem: !!x.tem, itens: x.itens.map(({ id, sabor, preco, tem, vence_em }) => ({ id, sabor, preco, tem: !!tem, vence_em })) }])), config: { gratisAcima: cent(g.frete_gratis_acima) ?? 5000, taxa: cent(g.taxa_entrega), entregas: g.entregas || [], feriados: g.feriados || [] } },
        { "Cache-Control": "public, max-age=0, must-revalidate", "Netlify-CDN-Cache-Control": "public, s-maxage=20, stale-while-revalidate=40" });
    } catch { return resp(503, { recado: "estoque fora do ar" }); }
  }
  if (req.method !== "POST") return resp(405, { recado: "método não aceito" }, { Allow: "GET, POST" });
  const origem = req.headers.get("origin"); try { if (!origem || new URL(origem).host !== new URL(req.url).host) return resp(403, { recado: "origem não aceita" }); } catch { return resp(403, { recado: "origem não aceita" }); }
  let b; try { const t = await req.text(); if (t.length > 20000) return resp(413, { recado: "pedido grande demais" }); b = JSON.parse(t); } catch { return resp(400, { recado: "pedido ilegível" }); }
  if (!b || typeof b !== "object") return resp(400, { recado: "pedido ilegível" });
  const ip = ctx?.ip || "sem-ip", itens = (Array.isArray(b.itens) ? b.itens : []).slice(0, 41).map((i) => ({ id: txt(i?.id, 40), quantidade: Number(i?.quantidade) }));
  // a pessoa pôs nome e WhatsApp e ainda não enviou: a loja fica sabendo se ela parar no meio (nf_carrinhos). A página não espera a resposta
  if (b.acao === "carrinho") {
    if (passou("c " + ip, 40)) return resp(429, {});
    try { const r = await rpc("rpc/nf_salvar_carrinho", { p_company: empresa, p: { chave: txt(b.chave, 80), nome: gente(b.cliente?.nome), telefone: txt(b.cliente?.telefone, 20), itens, origem: createHash("sha256").update(E("NF_ERP_CHAVE") + ip).digest("hex").slice(0, 20) } }); return resp(r.ok ? 200 : 422, { ok: r.ok }); } catch { return resp(503, {}); }
  }
  if (passou("p " + ip, 6)) return resp(429, { recado: "Muitos pedidos seguidos. Chame a gente no WhatsApp." });
  const e = b.entrega || {}, g = b.pagamento || {}, formas = { pix: "pix", cartao: "credito", link: "link", dinheiro: "dinheiro" };
  const p = { chave: txt(b.chave, 80), canal: "site", observacao: txt(b.observacao, 400), cliente: { nome: gente(b.cliente?.nome), telefone: txt(b.cliente?.telefone, 20) },
    entrega: { tipo: "entrega", cidade: e.cidade === "outra" ? "outra" : "Votuporanga", rua: txt(e.rua, 120), numero: txt(e.numero, 12), bairro: txt(e.bairro, 80), referencia: txt(e.referencia, 120), previsao: txt(e.previsao, 10) },
    pagamento: { forma: formas[g.forma] || "", quando: g.quando === "antes" ? "antes" : "na_entrega", troco: txt(g.troco, 20) }, itens };
  try {
    const r = await rpc("rpc/nf_criar_pedido", { p_company: empresa, p });
    if (r.ok) return resp(200, { ok: true, total: r.j.total, frete: r.j.frete, frete_a_combinar: r.j.frete_a_combinar });
    const m = /^([A-Z_]+): (.+)$/.exec(r.j?.message || ""); // só repassa recado que é nosso; erro interno do banco não sai daqui
    if (!m) return resp(503, { recado: "não consegui gravar o pedido" });
    return resp(["SEM_ESTOQUE", "INDISPONIVEL"].includes(m[1]) ? 409 : m[1] === "LIMITE" ? 429 : 422, { motivo: m[1], recado: m[2].charAt(0).toUpperCase() + m[2].slice(1) + "." });
  } catch { return resp(503, { recado: "não consegui gravar o pedido" }); }
};
// freio de verdade, da borda da Netlify, por endereço; o banco ainda limita pedidos em aberto por telefone (nf_criar_pedido)
export const config = { path: "/api/loja", rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] } };
