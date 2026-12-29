// O que a Lia sabe de cada produto (netlify/lib/conhecimento.mjs) contra a ficha do site (tools/catalogo/fichas.json).
// Cliente pergunta "quanto tem por dose?": se a ficha tem o número e a Lia não, a venda para. Em 29/12/2026 faltava em 24 produtos.
import fs from 'node:fs';
const raiz = new URL('../../', import.meta.url);
const m = await import(new URL('netlify/lib/conhecimento.mjs', raiz));
const K = m.CONHECIMENTO || m.default || Object.values(m).find((v) => v && typeof v === 'object' && !Array.isArray(v));
const bruto = JSON.parse(fs.readFileSync(new URL('tools/catalogo/fichas.json', raiz), 'utf8'));
const F = bruto.produtos || bruto;
const numeros = (s) => [...String(s).matchAll(/\d+(?:[.,]\d+)?/g)].map((x) => x[0].replace(',', '.'));
const naoConta = /^(peso l[ií]quido|embalagem|\d+ c[aá]psulas$)/i; // tamanho do pote já vem no nome do produto
let falhas = 0;
const erro = (t) => { falhas += 1; console.log('FALHOU', t); };

let com = 0;
for (const [slug, ficha] of Object.entries(F)) {
  const k = K[slug];
  if (!k || !ficha || typeof ficha !== 'object') continue;
  com += 1;
  const texto = new Set(numeros(k[1]));
  for (const d of ficha.diferenciais || []) {
    if (naoConta.test(d)) continue;
    const falta = numeros(d).filter((n) => !texto.has(n));
    if (falta.length) erro(`${slug}: a ficha diz "${d}" e a Lia não sabe ${falta.join(', ')}`);
  }
}
for (const [slug, k] of Object.entries(K)) {
  if (!Array.isArray(k)) continue;
  if ((k[0] || '').length > 500 || (k[1] || '').length > 500) erro(`${slug}: passou de 500 letras (${k[0].length} e ${k[1].length})`);
  if (/—/.test(k.join(' '))) erro(`${slug}: tem travessão`);
}
// Número de rótulo só com ficha conferida: em 29/12/2026 a Lia dizia 5,8 g de fibra no Psyllium, e o pote diz 12 g. O sachê da Byopure usa a ficha do pote.
for (const [slug, k] of Object.entries(K)) {
  if (!Array.isArray(k) || F[slug] || slug.startsWith('byopure-saches|')) continue;
  const solto = k[1].match(/\d+(?:[.,]\d+)? ?(?:mg|mcg|µg|UI)\b|\d+(?:[.,]\d+)? ?g de [a-zà-ú]+/i);
  if (solto) erro(`${slug}: "${solto[0]}" sem ficha conferida`);
}
// Como o cliente escreve de verdade no WhatsApp (mensagens de 2026: "wey" 30 vezes, "biopure" 9, "betalanina" 4...). A busca do CRM só acha palavra que exista.
const { comoEscreve } = await import(new URL('netlify/lib/busca.mjs', raiz));
const junto = (nome, busca = '') => comoEscreve(nome, busca).split(', ');
for (const [nome, palavras] of [
  ['Whey 2W 900g Byopure, Leitinho', ['wey', 'way', 'whei']], ['Byo Blast 150g Byopure, Lemon Citrus', ['byoblast', 'bioblast']], ['Byo Sek 300g Byopure', ['byosek', 'biosek']],
  ['Byo Hot 120 cáps Byopure', ['byohot', 'biohot']], ['Testo Boost 120 cáps Byopure', ['testoboost', 'testobost']], ['Beta Alanina 150g Byopure', ['betalanina', 'betaalanina']], ['Psyllium 216g NewNutrition', ['psilium', 'psylium']],
]) for (const p of palavras) if (!junto(nome).includes(p)) erro(`busca de "${nome}" não tem "${p}"`);
if (!junto('Byo Sek 300g', 'diurético, inchaço').includes('diurético')) erro('perdeu as palavras que já existiam');
if (comoEscreve('Whey X', 'a'.repeat(495)).length > 500) erro('busca passou de 500 letras');

// A promoção vai com a frase pronta: em 50 menções a Lia inverteu 2 ("de R$ 90,25 por R$ 95").
const { avisoDoItem } = await import(new URL('netlify/lib/aviso.mjs', raiz));
for (const [item, certo] of [
  [{ preco: 95, promo: 90.25 }, 'Em promoção: de R$ 95,00 por R$ 90,25, enquanto durar'], [{ preco: 95 }, undefined], [{ preco: 95, promo: null, vence_em: '2027-01-31' }, 'Validade: 31/01/2027'],
  [{ preco: '9.80', promo: '9.31', vence_em: '2027-01-31' }, 'Em promoção: de R$ 9,80 por R$ 9,31, enquanto durar. Validade: 31/01/2027'], [{ preco: 95, promo: 95 }, undefined],
]) if (avisoDoItem(item) !== certo) erro(`aviso de ${JSON.stringify(item)}: "${avisoDoItem(item)}"`);

// A tabela nutricional em foto e em texto (tools/gerar_tabelas.mjs): uma para cada ficha com tabela, sem número faltando e sem sobra. Ficha mudou? Rode o gerador.
const TAB = (await import(new URL('netlify/lib/tabelas.mjs', raiz))).default, PAG = new Set(JSON.parse(fs.readFileSync(new URL('tools/catalogo/produtos.json', raiz), 'utf8')).categorias.flatMap((c) => c.itens.map((p) => p.id)));
const comTabela = Object.keys(F).filter((id) => PAG.has(id) && F[id]?.tabela?.length), fotos = fs.readdirSync(new URL('catalogo/t', raiz)).filter((a) => a.endsWith('.jpg')).map((a) => a.slice(0, -4));
if (JSON.stringify(comTabela.slice().sort()) !== JSON.stringify(Object.keys(TAB).sort())) erro('tabelas.mjs não bate com as fichas');
if (JSON.stringify(comTabela.slice().sort()) !== JSON.stringify(fotos.sort())) erro('catalogo/t não bate com as fichas');
for (const id of comTabela) { for (const l of F[id].tabela) if (!TAB[id].includes(l[0] + ' ' + l[1])) erro(`${id}: a tabela em texto não tem "${l[0]} ${l[1]}"`); if (TAB[id].length > 1500) erro(`${id}: tabela longa demais`); }

console.log(`${com} produtos com ficha, ${comTabela.length} com a tabela em foto, ${Object.keys(K).length} textos, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
