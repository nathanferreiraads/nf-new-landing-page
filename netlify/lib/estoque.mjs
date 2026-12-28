// NF Suplementos · o que as funções do site usam para ler o NF Finance (só leitura). As chaves ficam só no servidor
export const E = (n) => (globalThis.Netlify?.env?.get(n) ?? process.env[n] ?? "").trim();
const cab = { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff" };
export const resp = (s, j, h = {}) => new Response(JSON.stringify(j), { status: s, headers: { ...cab, "Cache-Control": "no-store", ...h } });
export async function rpc(caminho, corpo) {
  const r = await fetch(`${E("NF_ERP_URL").replace(/\/$/, "")}/rest/v1/${caminho}`, { method: corpo ? "POST" : "GET", signal: AbortSignal.timeout(8000),
    headers: { apikey: E("NF_ERP_CHAVE"), Authorization: `Bearer ${E("NF_ERP_CHAVE")}`, "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined });
  return { ok: r.ok, status: r.status, j: await r.json().catch(() => null) };
}
// a loja do site e a primeira empresa, gravada pelo gatilho do banco (nf_abertura, que usuario nenhum le nem escreve).
// Enquanto ela nao existe, ou sem as chaves, vazio: 503 e o site segue com o retrato.
let achada = "";
export async function qualEmpresa() {
  if (!E("NF_ERP_URL") || !E("NF_ERP_CHAVE")) return ""; if (E("NF_ERP_EMPRESA")) return E("NF_ERP_EMPRESA"); if (achada) return achada;
  try { const r = await rpc("nf_abertura?select=company_id&limit=1"); if (r.ok && Array.isArray(r.j) && r.j[0]?.company_id) achada = String(r.j[0].company_id); } catch { /* sem empresa ainda */ }
  return achada;
}
export const nomeDoItem = (x, i) => x.nome + (i.sabor ? ", " + i.sabor : "");
// a porta da loja no NF CRM: só vale com o endereço certo e a senha, os dois no servidor (Netlify). Sem eles, tudo fica desligado
export const crm = () => /^https:\/\/[a-z0-9.-]+\/api\/public\/entradas\/loja$/.test(E("NF_CRM_URL")) && E("NF_CRM_TOKEN") ? { url: E("NF_CRM_URL"), senha: E("NF_CRM_TOKEN") } : null;
