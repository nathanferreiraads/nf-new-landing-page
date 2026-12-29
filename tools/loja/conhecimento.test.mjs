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
console.log(`${com} produtos com ficha, ${Object.keys(K).length} textos, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
