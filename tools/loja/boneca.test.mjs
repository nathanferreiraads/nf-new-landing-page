// Ela acenando no site e na bio (fase 1 da T146, 01/01/2027). Rodar:  node tools/loja/boneca.test.mjs <endereço>  (PARTE=1/2 roda metade)
// O que a revisão do plano cobrou: não tapar o "Ver pedido", sumir com janela aberta, não prometer a Lia, e o clique ser contado com nome próprio.
import { createRequire } from 'node:module'; import assert from 'node:assert';
const { chromium } = createRequire(process.env.HOME + '/nf-trabalho/nf-erp/app/package.json')('playwright');
const U = (process.argv[2] || 'http://localhost:8917').replace(/\/$/, ''), nav = await chromium.launch({ channel: 'chrome', headless: true }); let ok = 0, ruim = 0;
async function pagina(rota = '/', { w = 390, h = 844, cel = true, calmo = false, ctx } = {}) {
  const c = ctx || await nav.newContext({ viewport: { width: w, height: h }, isMobile: cel, hasTouch: cel, locale: 'pt-BR', reducedMotion: calmo ? 'reduce' : 'no-preference' });
  const p = await c.newPage(); p.erros = []; p.enviados = []; p.on('pageerror', e => p.erros.push(e.message));
  await c.route(/netlify\/functions|googletagmanager|facebook|google-analytics|wa\.me|whatsapp\.com|fonts\.g/, r => { p.enviados.push([r.request().url(), r.request().postData() || '']); return r.abort(); });
  await p.goto(U + rota, { waitUntil: 'load', timeout: 45000 }); return p;
}
const ELA = '#nf-boneca', vis = (p, s) => p.evaluate(x => { const e = document.querySelector(x); if (!e) return false; const r = e.getBoundingClientRect(), g = getComputedStyle(e); return r.width > 0 && r.height > 0 && g.visibility === 'visible' && Number(g.opacity) > 0.01; }, s);
const cx = (p, s) => p.evaluate(x => { const r = document.querySelector(x).getBoundingClientRect(); return { x: r.left, y: r.top, d: r.right, b: r.bottom, w: r.width, h: r.height }; }, s);
const bate = (a, b) => a.x < b.d && b.x < a.d && a.y < b.b && b.y < a.b;
const chegou = (p, t = 9000) => p.waitForSelector(ELA, { state: 'attached', timeout: t }), circulo = p => p.waitForSelector(ELA + '.so', { state: 'attached', timeout: 14000 });
const poe = async p => { const b = p.locator('article.p[data-id="byopure-creatina-pura-345g"]').last().locator('[data-acao] button').first(); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(500); };
const PROMESSA = /\blia\b|na hora|sem sair daqui|assistente|fernanda/i;
const casos = {
  'chega com o balão, acena, e não promete a Lia': async () => {
    const p = await pagina(); assert.equal(await vis(p, ELA), false, 'apareceu antes da hora'); await chegou(p); await p.waitForTimeout(600); assert.ok(await vis(p, ELA + ' .fala'));
    const t = await p.locator(ELA).innerText(); assert.match(t, /tire sua dúvida/i); assert.match(t, /whatsapp/i); assert.doesNotMatch(t, PROMESSA); const c = await cx(p, ELA); assert.ok(c.d <= 390 && c.b <= 844 && c.x >= 0, 'saiu da tela'); return p;
  },
  'encolhe sozinha para um círculo pequeno, no canto direito': async () => { const p = await pagina(); await circulo(p); await p.waitForTimeout(500); const c = await cx(p, ELA); assert.ok(c.w <= 66 && c.h <= 66, 'grande: ' + c.w); assert.ok(390 - c.d <= 16); assert.equal(await vis(p, ELA + ' .fala'), false); return p; },
  'com item no pedido, fica acima da barra e sem balão (390 e 360)': async () => {
    for (const w of [390, 360]) { const p = await pagina('/', { w, h: 740 }); await poe(p); await chegou(p); await p.waitForTimeout(900); assert.ok(await vis(p, '#barra')); assert.ok(await vis(p, ELA)); assert.equal(bate(await cx(p, ELA), await cx(p, '#barra')), false, 'cobre a barra em ' + w); assert.equal(await vis(p, ELA + ' .fala'), false); assert.deepEqual(p.erros, []); await p.context().close(); }
  },
  'pôs o item com ela já na tela: sobe na hora': async () => { const p = await pagina(); await chegou(p); await poe(p); await p.waitForTimeout(700); assert.equal(bate(await cx(p, ELA), await cx(p, '#barra')), false); return p; },
  'esvaziou o pedido: ela desce de volta': async () => { const p = await pagina(); await circulo(p); const a = (await cx(p, ELA)).b; await poe(p); await p.waitForTimeout(500); assert.ok((await cx(p, ELA)).b < a - 40); await p.evaluate(() => { document.getElementById('barra').hidden = true; }); await p.waitForTimeout(500); assert.ok(Math.abs((await cx(p, ELA)).b - a) < 3); return p; },
  'janela aberta: ela some, e volta ao fechar': async () => { const p = await pagina(); await circulo(p); const a = p.locator('article.p[data-id="byopure-creatina-pura-345g"]').last().locator('a.p-ver'); await a.scrollIntoViewIfNeeded(); await a.click(); await p.waitForTimeout(500); assert.equal(await vis(p, ELA), false); await p.locator('#pop .fechar').click(); await p.waitForTimeout(600); assert.ok(await vis(p, ELA)); return p; },
  'o x fecha o aceno, o círculo fica, e por 7 dias ela não acena de novo': async () => {
    const p = await pagina(); await chegou(p); await p.waitForTimeout(700); await p.locator(ELA + ' button').click(); await p.waitForTimeout(500); assert.ok(await vis(p, ELA)); assert.equal(await vis(p, ELA + ' .fala'), false);
    const q = await (await p.context().newPage()); await q.goto(U + '/', { waitUntil: 'load' }); await q.waitForSelector(ELA, { state: 'attached', timeout: 9000 }); await q.waitForTimeout(400); assert.equal(await vis(q, ELA + ' .fala'), false); assert.ok(await vis(q, ELA));
    await q.evaluate(() => { localStorage.setItem('nf_boneca', String(Date.now() - 8 * 864e5)); sessionStorage.clear(); }); await q.reload({ waitUntil: 'load' }); await q.waitForSelector(ELA, { state: 'attached', timeout: 9000 }); await q.waitForTimeout(600); assert.ok(await vis(q, ELA + ' .fala'), 'passou de 7 dias e não voltou'); return p;
  },
  'na segunda página da mesma visita já chega como círculo': async () => { const p = await pagina(); await chegou(p); await p.goto(U + '/catalogo/byopure-creatina-pura-345g/', { waitUntil: 'load' }); await chegou(p); await p.waitForTimeout(400); assert.equal(await vis(p, ELA + ' .fala'), false); return p; },
  'o toque abre o WhatsApp da loja, com o código do site e contado com nome próprio': async () => {
    const p = await pagina(); await circulo(p); const [n] = await Promise.all([p.context().waitForEvent('page', { timeout: 8000 }), p.locator(ELA + ' a').click()]); await n.close().catch(() => {}); const h = await p.locator(ELA + ' a').getAttribute('href');
    assert.match(h, /^https:\/\/wa\.me\/5517997587526\?text=/); assert.match(decodeURIComponent(h), /\u2060[\u200b\u200c]+\u2060/); await p.waitForTimeout(500); const pre = p.enviados.find(e => /pre-lead/.test(e[0])); assert.ok(pre, 'não avisou o painel'); assert.match(pre[1], /"slug":"site-catalogo:Ela acenando"/); return p;
  },
  'na página do produto, a mensagem já diz qual é': async () => { const p = await pagina('/catalogo/byopure-creatina-pura-345g/'); await chegou(p); assert.match(decodeURIComponent(await p.locator(ELA + ' a').getAttribute('href')), /creatina/i); return p; },
  'quem desliga animação vê ela parada': async () => { const p = await pagina('/', { calmo: true }); await chegou(p); await p.waitForTimeout(500); const n = await p.evaluate(s => document.querySelector(s).getAnimations({ subtree: true }).length, ELA); assert.equal(n, 0); return p; },
  'no computador não encosta na barra do pedido': async () => { const p = await pagina('/', { w: 1280, h: 800, cel: false }); await poe(p); await chegou(p); await p.waitForTimeout(700); assert.equal(bate(await cx(p, ELA), await cx(p, '#barra')), false); return p; },
  'landing page: não entra, lá já existe o botão fixo': async () => { const p = await pagina('/landing-page/'); await p.waitForTimeout(5200); assert.equal(await p.locator(ELA).count(), 0); return p; },
  'blog: aparece também': async () => { const p = await pagina('/blog/'); await chegou(p); assert.ok(await vis(p, ELA)); return p; },
  'bio: acena em cima do botão verde, sem tapar nada e sem promessa': async () => {
    for (const [w, h] of [[390, 844], [320, 568]]) { const p = await pagina('/bio/', { w, h }); await p.waitForTimeout(500); assert.ok(await vis(p, '.ela')); const t = await p.locator('.ela').innerText(); assert.match(t, /dúvida/i); assert.doesNotMatch(t, PROMESSA); const e = await cx(p, '.ela'), b = await cx(p, '.bio-wa'), c = await cx(p, '.chips'); assert.ok(e.b <= b.y + 2, 'entra no botão'); assert.ok(e.y >= c.b, 'encosta nas etiquetas'); assert.ok(e.x >= 0 && e.d <= w);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); assert.ok(b.b <= h, 'o botão verde saiu da primeira tela em ' + w + 'x' + h); assert.deepEqual(p.erros, []); await p.context().close(); }
  },
  'bio: o toque nela conta no painel com nome próprio, e no Meta como WhatsApp da bio': async () => { const p = await pagina('/bio/'); const [n] = await Promise.all([p.context().waitForEvent('page', { timeout: 8000 }), p.locator('.ela').click()]); await n.close().catch(() => {}); await p.waitForTimeout(500); assert.match(p.enviados.find(e => /pre-lead/.test(e[0]))[1], /"slug":"site-bio:Ela acenando"/); const w = p.enviados.filter(e => /site-capi/.test(e[0]) && /"whatsapp"/.test(e[1])); assert.equal(w.length, 1); return p; },
};
const so = process.argv[3] || '', [pt, de] = (process.env.PARTE || '1/1').split('/').map(Number), lista = Object.entries(casos).filter(([n], i) => n.includes(so) && i % de === pt - 1);
for (let i = 0; i < lista.length; i += 5) await Promise.all(lista.slice(i, i + 5).map(async ([n, f]) => { try { const p = await f(); if (p) { assert.deepEqual(p.erros, [], 'erro na página'); await p.context().close(); } ok++; console.log('ok   ' + n); } catch (e) { ruim++; console.log('RUIM ' + n + '\n     ' + String(e.message).split('\n')[0]); } }));
await nav.close(); console.log(ok + ' ok, ' + ruim + ' ruim'); process.exit(ruim ? 1 : 0);
