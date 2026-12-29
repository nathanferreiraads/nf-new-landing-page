// NF Suplementos · /api/pedido (28/12/2026). A pessoa pôs nome e WhatsApp no pedido: o servidor avisa o NF CRM. Se ela parar no meio, a Lia
// chama uma vez, no horário da loja. Contrato: nf-skills, nf-crm-nf/references/ligacao-loja.md, 4.4.
// NASCE DESLIGADO: sem NF_CRM_URL e NF_CRM_TOKEN responde 404, e a página nem tenta (config.avisa, em /api/loja).
// Nada entra no NF Finance (Nathan, 28/12). O nome e o preço dos itens vêm de lá, nunca do navegador. A senha nunca sai daqui.
import { crm, nomeDoItem, qualEmpresa, resp, rpc } from "../lib/estoque.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, DEZ_MIN = 6e5, vezes = new Map();
// freio simples, a cada 10 minutos. Vale por instância da função: o da borda está no config, e o CRM tem os limites dele
const recentes = (k) => (vezes.get(k) || []).filter((x) => Date.now() - x < DEZ_MIN);
function passou(k, max) { if (vezes.size > 5000) for (const x of vezes.keys()) if (!recentes(x).length) vezes.delete(x); const v = recentes(k); if (v.length >= max) return true; vezes.set(k, [...v, Date.now()]); return false; }
// nome é só letra: a equipe lê no grupo e a Lia lê na conversa
const gente = (v) => String(v ?? "").slice(0, 200).replace(/\s+/g, " ").replace(/[^\p{L}\p{M} .'-]/gu, "").replace(/ +/g, " ").trim().slice(0, 60);
function fone(v) { let d = String(v ?? "").slice(0, 40).replace(/\D/g, ""); if (d.length > 11 && d.startsWith("55")) d = d.slice(2); return /^[1-9]\d9\d{8}$/.test(d) || /^[1-9]\d[2-9]\d{7}$/.test(d) ? d : ""; }

async function avisa(porta, corpo) {
  for (let i = 0; i < 2; i++) {
    let s = 0;
    try { s = (await fetch(porta.url, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(4000), headers: { "Content-Type": "application/json", Authorization: `Bearer ${porta.senha}` }, body: JSON.stringify(corpo) })).status; } catch { /* rede */ }
    if (s === 200) return true;
    console.warn("pedido começado: o CRM respondeu " + (s || "nada")); // sem dado de ninguém no registro
    if (s === 400 || s === 413) return false; // corpo errado: repetir não adianta
    if (!i) await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

export default async (req, ctx) => {
  if (req.method !== "POST") return resp(405, {}, { Allow: "POST" });
  const porta = crm(); if (!porta) return resp(404, {});
  try { if (new URL(req.headers.get("origin")).host !== new URL(req.url).host) return resp(403, {}); } catch { return resp(403, {}); }
  const ip = ctx?.ip || "sem-ip"; if (passou("ip " + ip, 40)) return resp(429, {});
  let b; try { const t = await req.text(); if (t.length > 8000) return resp(413, {}); b = JSON.parse(t); } catch { return resp(400, {}); }
  const nome = gente(b?.nome), tel = fone(b?.telefone), quer = new Map();
  for (const i of Array.isArray(b?.itens) ? b.itens.slice(0, 30) : []) { const q = Math.trunc(Number(i?.quantidade)); if (UUID.test(i?.id) && q >= 1) quer.set(i.id, Math.min(50, (quer.get(i.id) || 0) + q)); }
  if (!UUID.test(b?.id) || nome.length < 2 || !tel || !quer.size) return resp(422, {});
  // o mesmo WhatsApp de vários lugares, ou muitos WhatsApps do mesmo lugar: é brincadeira com o número dos outros
  if (passou("tel " + tel, 12) || (!recentes("par " + ip + tel).length && passou("novo " + ip, 5))) return resp(429, {}); passou("par " + ip + tel, 1);
  let itens = [], total = 0;
  try {
    const empresa = await qualEmpresa(), c = empresa && await rpc("rpc/nf_catalogo", { p_company: empresa }); if (!c?.ok || !Array.isArray(c.j)) return resp(503, {});
    for (const x of c.j) for (const i of x.itens) if (quer.has(i.id)) { itens.push({ nome: nomeDoItem(x, i), quantidade: quer.get(i.id), ordem: [...quer.keys()].indexOf(i.id) }); total += Math.round(Number(i.preco) * 100) * quer.get(i.id); }
  } catch { return resp(503, {}); }
  if (!itens.length) return resp(422, {});
  itens = itens.sort((a, z) => a.ordem - z.ordem).map(({ nome, quantidade }) => ({ nome, quantidade }));
  const ok = await avisa(porta, { event: "cart.started", id: b.id.toLowerCase(), nome, telefone: tel, total_centavos: total, itens, abriu_whatsapp: b.abriu_whatsapp === true });
  return resp(ok ? 200 : 502, { ok });
};
export const config = { path: "/api/pedido", rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] } };
