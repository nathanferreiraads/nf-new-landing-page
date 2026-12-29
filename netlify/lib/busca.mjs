// Como o cliente escreve no WhatsApp: o nome tudo junto ("byoblast", "testoboost") e os erros que mais apareceram nas conversas de 2026 ("wey", "betalanina").
// Serve só para achar o produto: a Lia não lê estas palavras. Vale para todo item, até o que for criado depois no NF Finance.
const limpo = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ERROS = [[/\bwhey\b/, ["wey", "way", "whei", "uei"]], [/\bpsyllium\b/, ["psilium", "psylium", "psillium"]], [/\btesto boost\b/, ["testobost", "testobust"]], [/\bbeta alanina\b/, ["betalanina"]],
  [/\bcreatina\b/, ["cretina"]], [/\bmammut\b/, ["mamute"]], [/\bcoffee?\b/, ["cofe", "coffe"]], [/\bcrazyness\b/, ["crazness", "craziness"]], [/\btermogenico\b/, ["termogenio"]]];

export function comoEscreve(nome, busca = "") {
  const n = limpo(nome).replace(/[^a-z0-9]+/g, " ").trim(), [a, b] = n.split(" "), mais = [];
  if (/^[a-z]{3,}$/.test(a || "") && /^[a-z]{2,}$/.test(b || "")) mais.push(a + b);
  if (a === "byo" && b) mais.push("bio" + b);
  else if (/^byo[a-z]{3,}$/.test(a || "")) mais.push("bio" + a.slice(3));
  for (const [r, l] of ERROS) if (r.test(n)) mais.push(...l);
  const tem = new Set(String(busca || "").split(/,\s*/).filter(Boolean));
  let s = [...tem].join(", ");
  for (const p of mais) if (!tem.has(p) && s.length + p.length + 2 <= 500) { tem.add(p); s = s ? `${s}, ${p}` : p; }
  return s;
}
