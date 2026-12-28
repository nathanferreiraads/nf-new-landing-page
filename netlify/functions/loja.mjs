// NF Suplementos · /api/loja (26/12/2026)
// O que a loja tem (tem ou não tem; nunca quantidade nem custo), o preço e as regras de entrega. SÓ LEITURA desde 28/12/2026: o pedido do site vai
// para o WhatsApp e não entra no NF Finance (Nathan). Lá entra a venda, lançada no Caixa depois de entregue, com o valor cobrado.
// A chave do ERP fica só aqui. Sem as variáveis, responde 503 e a página segue com o retrato embutido.
const E = (n) => (globalThis.Netlify?.env?.get(n) ?? process.env[n] ?? "").trim();
const cab = { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff" };
const resp = (s, j, h = {}) => new Response(JSON.stringify(j), { status: s, headers: { ...cab, "Cache-Control": "no-store", ...h } });
async function rpc(caminho, corpo) {
  const r = await fetch(`${E("NF_ERP_URL").replace(/\/$/, "")}/rest/v1/${caminho}`, { method: corpo ? "POST" : "GET", signal: AbortSignal.timeout(8000),
    headers: { apikey: E("NF_ERP_CHAVE"), Authorization: `Bearer ${E("NF_ERP_CHAVE")}`, "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined });
  return { ok: r.ok, status: r.status, j: await r.json().catch(() => null) };
}

// a loja do site e a primeira empresa, gravada pelo gatilho do banco (nf_abertura, que usuario nenhum le nem escreve).
// Enquanto ela nao existe, 503 e o site segue com o retrato.
let achada = "";
async function qualEmpresa() {
  if (E("NF_ERP_EMPRESA")) return E("NF_ERP_EMPRESA"); if (achada) return achada;
  try { const r = await rpc("nf_abertura?select=company_id&limit=1"); if (r.ok && Array.isArray(r.j) && r.j[0]?.company_id) achada = String(r.j[0].company_id); } catch { /* sem empresa ainda */ }
  return achada;
}

export default async (req) => {
  if (req.method !== "GET") return resp(405, { recado: "método não aceito" }, { Allow: "GET" });
  if (!E("NF_ERP_URL") || !E("NF_ERP_CHAVE")) return resp(503, { recado: "loja sem ligação com o estoque" });
  const empresa = await qualEmpresa(); if (!empresa) return resp(503, { recado: "loja sem ligação com o estoque" });
  try {
    const [c, k] = await Promise.all([rpc("rpc/nf_catalogo", { p_company: empresa }), rpc(`nf_config?company_id=eq.${encodeURIComponent(empresa)}&select=frete_gratis_acima,taxa_entrega,entregas,feriados`)]);
    if (!c.ok || !Array.isArray(c.j) || !k.ok) return resp(503, { recado: "estoque fora do ar" });
    const g = k.j?.[0] || {}, cent = (v) => (v == null ? null : Math.round(Number(v) * 100));
    return resp(200, { produtos: Object.fromEntries(c.j.map((x) => [x.slug, { tem: !!x.tem, itens: x.itens.map(({ id, sabor, preco, tem, vence_em }) => ({ id, sabor, preco, tem: !!tem, vence_em })) }])), config: { gratisAcima: cent(g.frete_gratis_acima) ?? 5000, taxa: cent(g.taxa_entrega), entregas: g.entregas || [], feriados: g.feriados || [] } },
      { "Cache-Control": "public, max-age=0, must-revalidate", "Netlify-CDN-Cache-Control": "public, s-maxage=20, stale-while-revalidate=40" });
  } catch { return resp(503, { recado: "estoque fora do ar" }); }
};
// freio da borda da Netlify, por endereço
export const config = { path: "/api/loja", rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] } };
