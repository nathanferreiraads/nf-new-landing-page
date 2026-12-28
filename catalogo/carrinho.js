/* NF Suplementos · loja (26/12/2026). O estoque vem do bloco #loja da página (retrato) e, com o ERP no ar, de /api/loja.
   Nunca mostra quantidade. O pedido vai SÓ para o WhatsApp (Nathan, 28/12/2026): no NF Finance entra a venda, lançada no Caixa
   depois de entregue, com o valor cobrado. Nada do que a pessoa escreve aqui é mandado para lá.
   Com o NF CRM ligado no servidor (config.avisa), quem pôs nome e WhatsApp e parou no meio é avisado à loja, e o formulário diz isso.
   O <a> de envio leva só um texto neutro no endereço: nome, telefone e rua NÃO podem ficar no href, porque o Tag Manager lê o
   href de todo clique e mandaria isso ao Google e ao Meta. O /js/nf-rastreio.js grava o clique (data-produto) e põe o código do
   visitante; aí a mensagem completa é montada e aberta por aqui. Sem emoji: pelo wa.me ele chega quebrado.
   27/12/2026: o produto abre numa janela só (foto, sabor, benefícios e tabela), já com o texto e no tamanho certo; adicionou,
   o caminho para o pedido aparece ali mesmo; e cada janela aberta vale um "voltar" do celular. Teste: tools/loja/carrinho.test.mjs */
(function () {
  "use strict";
  var D = document, W = window, NUMERO = "5517997587526", CHAVE = "nf_loja_v2", CLI = "nf_loja_cliente";
  var $ = function (id) { return D.getElementById(id); };
  var L = JSON.parse($("loja").textContent), C = L.config, prod = {}, item = {};   // item: "slug|sabor" -> {slug, sabor, preco, tem, vence}
  function cent(v) { return Math.round(Number(v) * 100); }
  function brl(c) { var r = Math.floor(c / 100), ct = c % 100; return "R$ " + String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + (ct < 10 ? "0" : "") + ct; }
  function carregar(dados) {
    item = {}; Object.keys(dados).forEach(function (s) { if (!prod[s]) return; prod[s].tem = dados[s].tem; prod[s].itens = dados[s].itens.map(function (i) { var k = s + "|" + (i.sabor || ""); item[k] = { k: k, id: i.id, slug: s, sabor: i.sabor || "", preco: cent(i.preco), tem: i.tem, vence: i.vence_em || "" }; return k; }); });
  }
  var cards = D.querySelectorAll(".p[data-id]"), cartoes = {};
  cards.forEach(function (c) {
    var id = c.getAttribute("data-id"), im = c.querySelector("img"), a = c.querySelector("a.p-ver"), d = c.querySelector(".p-desc"); (cartoes[id] = cartoes[id] || []).push(c);
    if (!prod[id]) prod[id] = { nome: c.getAttribute("data-nome"), desc: d ? d.textContent : "", href: a ? a.getAttribute("href") : "", preco: +c.getAttribute("data-preco"), de: +c.getAttribute("data-de") || 0, img: im ? im.getAttribute("src") : "", tem: false, itens: [] };
  });
  carregar(L.produtos);
  function disp(s) { return prod[s].itens.filter(function (k) { return item[k].tem; }); }
  function nome(k) { var i = item[k]; return prod[i.slug].nome + (i.sabor ? " · " + i.sabor : ""); }
  // o preço do cartão e da janela acompanha o NF Finance: o menor entre os sabores que tem (ou entre todos, se acabou)
  function porPreco(p, m) {
    var v = p.itens.filter(function (k) { return item[k].tem; }); if (!v.length) v = p.itens;
    v = v.map(function (k) { return item[k].preco; }).filter(function (x) { return x > 0; }); if (!v.length || !m) return;
    p.preco = Math.min.apply(null, v); m.textContent = "";
    if (p.de > p.preco) m.appendChild(el("s", "", brl(p.de))); if (Math.max.apply(null, v) > p.preco) m.appendChild(el("small", "", "a partir de ")); m.appendChild(el("strong", "", brl(p.preco)));
  }
  function precos() { cards.forEach(function (c) { porPreco(prod[c.getAttribute("data-id")], c.querySelector(".p-preco")); }); }
  function mes(d) { return d ? d.slice(5, 7) + "/" + d.slice(0, 4) : ""; }

  var pedido = {}, ordem = [], passo = 1, tentou = false, qual = "", desde = 0;   // qual: o código deste pedido, para o CRM. Enviou, ou passou de 2 horas, o próximo é outro
  try { var sv = JSON.parse(W.localStorage.getItem(CHAVE) || "null"); if (sv && sv.itens) sv.itens.forEach(function (x) { if (item[x[0]] && item[x[0]].tem && x[1] > 0) { pedido[x[0]] = Math.min(50, x[1] | 0); ordem.push(x[0]); } }); if (sv && sv.obs) $("obs").value = String(sv.obs).slice(0, 200); if (sv && sv.qual) { qual = String(sv.qual); desde = +sv.desde || 0; } } catch (e) {}
  var campos = ["nome", "tel", "cidade", "rua", "numero", "bairro", "ref", "troco"];
  try { var cl = JSON.parse(W.localStorage.getItem(CLI) || "null"); if (cl) campos.forEach(function (c) { if (cl[c] && c !== "troco") $("f-" + c).value = cl[c]; }); } catch (e) {}
  function guardar() { try { W.localStorage.setItem(CHAVE, JSON.stringify({ itens: ordem.map(function (k) { return [k, pedido[k]]; }), obs: $("obs").value, qual: qual, desde: desde })); } catch (e) {} }
  function guardarCliente() { var o = {}; campos.forEach(function (c) { o[c] = $("f-" + c).value; }); try { W.localStorage.setItem(CLI, JSON.stringify(o)); } catch (e) {} }
  function contar() { var n = 0, t = 0; ordem.forEach(function (k) { n += pedido[k]; t += pedido[k] * item[k].preco; }); return { n: n, t: t }; }
  function mudar(k, delta) {
    if (!item[k] || (delta > 0 && !item[k].tem)) return; var q = Math.min(50, (pedido[k] || 0) + delta);
    if (q <= 0) { delete pedido[k]; ordem = ordem.filter(function (x) { return x !== k; }); } else { if (!pedido[k]) ordem.push(k); pedido[k] = q; }
    guardar(); pintar(item[k].slug); if (delta > 0) pulsar(aberta === "pop" ? $("pop-ver") : $("barra"));
  }
  function pulsar(el) { if (!el) return; el.classList.remove("pulso"); void el.offsetWidth; el.classList.add("pulso"); }
  function el(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  // redesenhar um pedaço não pode roubar o foco de quem usa teclado ou leitor de tela
  function refazer(cx, fn) {
    var a = D.activeElement, dentro = cx.contains(a), k = dentro ? a.getAttribute("data-k") : "", c = dentro ? a.className : ""; cx.textContent = ""; fn(cx); if (!dentro) return;
    var b = [].filter.call(cx.querySelectorAll("button,a"), function (x) { return !x.disabled && (!k || x.getAttribute("data-k") === k); }), f = b.filter(function (x) { return x.className === c; })[0] || b[b.length - 1]; if (f) f.focus({ preventScroll: true });
  }
  function botoes(k) {
    var b = el("span", "qtd" + (pedido[k] ? " tem" : "")), q = pedido[k] || 0;
    var m = el("button", "menos", "−"), n = el("span", "n", q), a = el("button", "mais", "+"); m.type = a.type = "button"; m.disabled = !q; m.setAttribute("data-k", k); a.setAttribute("data-k", k);
    m.setAttribute("aria-label", "Tirar um " + nome(k)); a.setAttribute("aria-label", "Mais um " + nome(k)); m.onclick = function () { mudar(k, -1); }; a.onclick = function () { mudar(k, 1); };
    b.appendChild(m); b.appendChild(n); b.appendChild(a); return b;
  }

  // ---- entrega ----
  function fora() { return $("f-cidade").value === "outra"; }
  function frete(t) { if (fora()) return { v: 0, txt: "a combinar", comb: true }; if (t >= C.gratisAcima) return { v: 0, txt: "grátis" }; return C.taxa == null ? { v: 0, txt: "a combinar", comb: true } : { v: C.taxa, txt: brl(C.taxa) }; }
  function prox() { return W.nfProximaEntrega ? W.nfProximaEntrega(C, new Date()) : null; }
  function pintarEntrega() {
    var p = prox(), s = contar(), h = $("tira-hora");
    if (h && p) h.textContent = p.hoje ? "Peça até as " + p.corte + " e receba hoje, " + p.janela + "." : "Próxima entrega: " + p.texto + ".";
    $("quando").textContent = fora() ? "Fora de Votuporanga a gente combina a retirada ou a entrega no WhatsApp." : p ? "Você recebe " + p.texto + "." : "A gente combina a entrega no WhatsApp.";
    // gratisAcima 0 = grátis em qualquer valor (28/12/2026): sem régua. Se a regra dos R$ 50 voltar no NF Finance, a régua volta sozinha
    var sempre = !C.gratisAcima, falta = C.gratisAcima - s.t, livre = falta <= 0, vale = !!s.n && !fora(), larg = Math.min(100, Math.round(s.t / C.gratisAcima * 100)) + "%", curto = livre ? "Entrega grátis liberada" : "Faltam " + brl(falta) + " para a entrega grátis";
    $("gratis").hidden = !vale || sempre; $("gratis").classList.toggle("ok", livre); $("gratis-i").style.width = larg;
    $("gratis-t").textContent = livre ? "Entrega grátis em Votuporanga liberada." : "Adicione mais " + brl(falta) + " e ganhe a entrega grátis em Votuporanga.";
    $("barra-g").textContent = vale ? (sempre ? "Entrega grátis" : curto) : ""; $("pop-gratis").hidden = !vale || sempre; $("pop-gratis").classList.toggle("ok", livre); $("pop-gratis-i").style.width = larg; if ($("pop-gratis-t").textContent !== curto) $("pop-gratis-t").textContent = curto;
    var add = $("gratis-add"); add.textContent = "";
    if (falta > 0 && passo === 1) Object.keys(item).filter(function (k) { return item[k].tem && !pedido[k] && item[k].preco >= falta && item[k].slug.indexOf("nf-suplementos-") !== 0; }).sort(function (a, b) { return item[a].preco - item[b].preco; })
      .filter(function (k, i, v) { return v.findIndex(function (x) { return item[x].slug === item[k].slug; }) === i; }).slice(0, 2).forEach(function (k) { var b = el("button", "", "+ " + nome(k) + " · " + brl(item[k].preco)); b.type = "button"; b.onclick = function () { mudar(k, 1); }; add.appendChild(b); });
  }

  // ---- fechamento ----
  function v(c) { return $("f-" + c).value.replace(/\s+/g, " ").trim(); }
  function forma() { var r = D.querySelector("input[name=forma]:checked"); return r ? r.value : ""; }
  function tel() { var d = v("tel").replace(/\D/g, ""); if (d.length > 11 && d.indexOf("55") === 0) d = d.slice(2); return /^[1-9]\d9\d{8}$/.test(d) || /^[1-9]\d[2-9]\d{7}$/.test(d) ? d : ""; }
  function erros() { var e = []; if (v("nome").length < 2) e.push(["nome", "Escreva o seu nome"]); if (!tel()) e.push(["tel", "Confira o WhatsApp com DDD"]); if (!forma()) e.push(["forma", "Escolha como vai pagar"]); return e; }
  function limpo(t) { return String(t).replace(/[^\S\n]+/g, " ").replace(/[\u2190-\u2BFF\uFE0F\u200D\uD800-\uDFFF®©™]/g, "").replace(/[*_~`]/g, "").trim(); }
  // o endereço é opcional: sem a rua, a loja combina na conversa
  function endereco() {
    var rua = limpo(v("rua")), lugar = [limpo(v("bairro")), fora() ? (v("bairro") ? "" : "outra cidade da região") : "Votuporanga"].filter(Boolean).join(", ");
    return rua.length < 3 ? "a combinar no WhatsApp (" + lugar + ")" : rua + ", " + (limpo(v("numero")) || "número a confirmar") + ", " + lugar;
  }
  function mensagem() {
    var s = contar(), f = frete(s.t), p = prox(), l = ["Olá! Quero fazer este pedido pelo catálogo:", ""];
    ordem.forEach(function (k) { l.push("• *" + pedido[k] + "x " + limpo(nome(k)) + "*", "  " + brl(pedido[k] * item[k].preco) + (item[k].vence ? " (validade " + mes(item[k].vence) + ")" : "")); });
    l.push("", "Produtos: " + brl(s.t), "Entrega: " + f.txt, "*Total: " + brl(s.t + f.v) + (f.comb ? " + entrega" : "") + "*", "");
    l.push("*Entrega:* " + (fora() ? "a combinar" : p ? p.texto : "a combinar"), "*Endereço:* " + endereco()); if (v("ref")) l.push("*Referência:* " + limpo(v("ref")));
    var fm = C.formas.filter(function (x) { return x[0] === forma(); })[0]; l.push("*Pagamento:* " + (fm ? fm[1] : "") + (forma() === "dinheiro" && v("troco") ? ", troco para " + limpo(v("troco")) : ""));
    l.push("*Nome:* " + limpo(v("nome")), "*WhatsApp:* " + tel().replace(/^(\d\d)(\d{4,5})(\d{4})$/, "($1) $2-$3")); var o = limpo($("obs").value).trim(); if (o) l.push("*Observação:* " + o); return l.join("\n");
  }
  function resumo() { return ("pedido: " + ordem.map(function (k) { return pedido[k] + "x " + nome(k); }).join(" + ")).slice(0, 88); }
  function pintarEnvio() {
    var a = $("enviar"), ok = passo === 2 && !erros().length && !C.api; a.hidden = !ok; $("conferir").hidden = passo !== 2 || ok; $("continuar").hidden = passo !== 1; $("de-novo").hidden = passo !== 3;
    D.querySelectorAll(".erro").forEach(function (x) { x.textContent = ""; }); D.querySelectorAll(".ruim").forEach(function (x) { x.classList.remove("ruim"); });
    if (tentou) erros().forEach(function (e) { $("e-" + e[0]).textContent = e[1]; $("cx-" + e[0]).classList.add("ruim"); });
    $("cx-troco").hidden = forma() !== "dinheiro"; $("rot-bairro").textContent = fora() ? "Cidade e bairro" : "Bairro";
    if (ok) a.setAttribute("data-produto", resumo());
    if (passo === 2 && !erros().length) { W.clearTimeout(espera); espera = W.setTimeout(iniciou, 1500); }
  }
  // dados preenchidos = InitiateCheckout, uma vez por pedido (muda o carrinho, conta de novo). No clique sai na hora.
  var espera = 0, jaFoi = "";
  function iniciou() {
    W.clearTimeout(espera); if (passo !== 2 || erros().length || !W.NF || !W.NF.checkout) return;
    var s = contar(), marca = ordem.map(function (k) { return k + "x" + pedido[k]; }).join(","); if (!s.n || marca === jaFoi) return; jaFoi = marca;
    var ids = []; ordem.forEach(function (k) { if (ids.indexOf(item[k].slug) < 0) ids.push(item[k].slug); });
    W.NF.checkout({ valor: s.t / 100, itens: s.n, ids: ids, nome: resumo() }, { nome: v("nome"), telefone: tel(), cidade: fora() ? "" : "Votuporanga" });
  }
  // pôs nome e WhatsApp: a loja fica sabendo se a pessoa parar no meio. Espera 3 s sem mexer; saiu da página ou abriu o WhatsApp, vai na hora
  var relogio = 0, foi = "";
  function codigo() { return W.crypto && W.crypto.randomUUID ? W.crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); }); }
  function avisar(abriu) {
    W.clearTimeout(relogio); relogio = 0; if (!C.avisa || !ordem.length || v("nome").length < 2 || !tel() || (passo !== 2 && !foi)) return;
    var b = { nome: v("nome"), telefone: tel(), itens: ordem.map(function (k) { return { id: item[k].id, quantidade: pedido[k] }; }), abriu_whatsapp: abriu === true }, m = JSON.stringify(b);
    if (m === foi) return; foi = m; if (!qual || Date.now() - desde > 72e5) { qual = codigo(); desde = Date.now(); guardar(); } b.id = qual;
    try { fetch("/api/pedido", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).catch(function () {}); } catch (e) {}
  }
  function esperarAviso() { W.clearTimeout(relogio); relogio = C.avisa ? W.setTimeout(avisar, 3000) : 0; }
  D.addEventListener("visibilitychange", function () { if (D.visibilityState === "hidden" && relogio) avisar(); });
  // dúvida: link novo a cada vez, porque o rastreio marca o link com o texto que ele tinha
  function duvida(cx, sobre, marca) {
    cx.textContent = ""; var a = el("a", "duvida"); a.target = "_blank"; a.rel = "noopener"; a.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent("Olá! " + sobre); a.setAttribute("data-produto", "dúvida: " + marca.slice(0, 80));
    a.appendChild(D.querySelector(".header-wa svg").cloneNode(true)); a.appendChild(el("span", "", "Tirar dúvida no WhatsApp")); cx.appendChild(a);
  }
  // enviou: o pedido desta página acabou, e o próximo começa vazio
  var ENVIADO = "nf_enviado", link = "";
  function enviou(u) { link = u; pedido = {}; ordem = []; $("obs").value = ""; qual = foi = ""; guardar(); try { W.sessionStorage.setItem(ENVIADO, u); } catch (e) {} irPasso(3); }
  $("de-novo").onclick = function () { abrirZap(link); };
  function abrirZap(u) { var j = W.open(u, "_blank"); if (j) { try { j.opener = null; } catch (e) {} } else W.location.href = u; }
  // endereço com a mensagem inteira, montado só na hora do clique; o código invisível do rastreio vai depois da 1a palavra
  function zap() { var h = "", m = ""; try { h = decodeURIComponent($("enviar").getAttribute("href")); m = (h.match(/[\u200b\u200c\u2060]+/) || [""])[0]; } catch (e) {} return "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(mensagem().replace(/^(\S+)/, "$1" + m)); }
  $("enviar").addEventListener("click", function (ev) { ev.preventDefault(); iniciou(); avisar(true); var u = zap(); abrirZap(u); W.setTimeout(function () { enviou(u); }, 0); });
  // camiseta tem tamanho, o resto tem sabor
  function tipo(id) { return prod[id].itens.every(function (k) { return /^Tamanho/.test(item[k].sabor || ""); }) ? "tamanho" : "sabor"; }
  // o botao de comprar, igual no cartao e na janela do produto
  function quantos(id) { return prod[id].itens.reduce(function (t, k) { return t + (pedido[k] || 0); }, 0); }
  function acaoDe(id, cx, janela) {
    refazer(cx, function (pe) {
      var d = disp(id), n = quantos(id), t = tipo(id);
      if (!d.length) { var w = el("a", "avise", "Me avise quando chegar"); w.target = "_blank"; w.rel = "noopener"; w.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent("Olá! Me avisa quando chegar: " + prod[id].nome + "?"); w.setAttribute("data-produto", "avise: " + prod[id].nome.slice(0, 80)); pe.appendChild(w); }
      else if (d.length === 1 && n) pe.appendChild(botoes(d[0]));
      else {
        var txt = d.length === 1 ? "Adicionar" : janela ? "Escolha o " + t + " acima" : n ? n + " no pedido · " + t + (t === "sabor" ? "es" : "s") : "Escolher " + t, b = el("button", "por" + (n ? " tem" : ""), txt); b.type = "button"; b.setAttribute("aria-label", txt + ": " + prod[id].nome);
        if (janela && d.length === 1) b.appendChild(el("b", "", brl(item[d[0]].preco)));
        b.onclick = d.length === 1 ? function () { mudar(d[0], 1); } : janela ? function () { $("pop-sab").scrollIntoView({ block: "center" }); pulsar($("sab-lista")); } : function () { abrirProduto(id); }; pe.appendChild(b);
      }
    });
  }
  // so: redesenha o cartão de um produto. Sem ele, todos (abertura da página e estoque novo)
  function pintar(so) {
    var s = contar(), f = frete(s.t);
    (so ? [so] : Object.keys(cartoes)).forEach(function (id) { cartoes[id].forEach(function (c) { c.classList.toggle("esgotado", !disp(id).length); acaoDe(id, c.querySelector("[data-acao]")); }); });
    if (fichaDe) pintarProduto();
    $("barra").hidden = !s.n; $("barra-n").textContent = s.n; $("barra-v").textContent = brl(s.t);
    refazer($("itens"), function (ul) { ordem.forEach(function (k) { var li = el("li"), m = el("span", "mini"), im = el("img"); im.alt = ""; im.src = prod[item[k].slug].img; m.appendChild(im); li.appendChild(m); li.appendChild(el("span", "nm", nome(k))); li.appendChild(el("span", "vl", brl(pedido[k] * item[k].preco))); li.appendChild(el("span", "un", brl(item[k].preco) + " cada" + (item[k].vence ? " · vale até " + mes(item[k].vence) : ""))); li.appendChild(botoes(k)); ul.appendChild(li); }); });
    if (!s.n && passo !== 3) passo = 1; $("pedido-vazio").hidden = !!s.n || passo === 3; if (s.n) $("acabou").textContent = ""; [1, 2, 3].forEach(function (n) { $("passo" + n).hidden = passo !== n; }); $("obs-caixa").hidden = $("limpar").hidden = !s.n; $("duvida-pedido").hidden = passo === 3; $("pedido-pe").hidden = !s.n && passo !== 3; $("total").parentNode.hidden = passo === 3; $("voltar").hidden = passo !== 2; $("t-pedido").textContent = ["Seu pedido", "Entrega e pagamento", "Pedido pronto"][passo - 1]; $("mais-prod").textContent = s.n ? "+ Adicionar mais produtos" : "Escolher produtos";
    duvida($("duvida-pedido"), s.n ? "Estou montando um pedido no site e tenho uma dúvida: " + ordem.map(function (k) { return pedido[k] + "x " + nome(k); }).join(", ") + "." : "Tenho uma dúvida.", s.n ? resumo() : "pedido");
    $("d-tel").hidden = !C.avisa; pintarTotal(s, f); pintarEntrega(); pintarEnvio(); esperarAviso();
  }
  function pintarTotal(s, f) { $("lin-frete").textContent = s.n + (s.n === 1 ? " item" : " itens") + ", entrega " + f.txt; $("total").textContent = brl(s.t + f.v); }

  // ---- janela do produto: foto, sabores, benefícios e tabela ----
  var fichaDe = null, TAM = ["PP", "P", "M", "G", "GG", "XG"], ESPERA = '<div class="esq" aria-label="Carregando"><i></i><i></i><i></i><i></i><i></i></div>';
  function pintarProduto() {
    var id = fichaDe, p = prod[id], d = disp(id), n = quantos(id), t = tipo(id), ver = $("pop-ver"), so = d.length === 1 ? item[d[0]] : null, ordemT = function (k) { return TAM.indexOf((item[k].sabor || "").replace("Tamanho ", "")); };
    porPreco(p, $("pop-preco")); $("pop").classList.toggle("com-sab", d.length > 1); $("pop").classList.toggle("sem", !d.length);
    $("pop-info").textContent = !d.length ? "Esgotado no momento" : "Pronta entrega" + (so && so.sabor ? " · " + so.sabor : "") + (so && so.vence ? " · vale até " + mes(so.vence) : "");
    $("pop-sab").hidden = d.length < 2; $("t-sab").textContent = "Escolha o " + t; if (t === "tamanho") p.itens.sort(function (a, b) { return ordemT(a) - ordemT(b); });
    refazer($("sab-lista"), function (ul) { if (d.length > 1) p.itens.forEach(function (k) { var i = item[k], li = el("li", i.tem ? "" : "sem"); li.appendChild(el("span", "sab-n", i.sabor || p.nome)); li.appendChild(el("span", "sab-p", i.tem ? brl(i.preco) + (i.vence ? " · vale até " + mes(i.vence) : "") : "Esgotado")); if (i.tem) li.appendChild(botoes(k)); ul.appendChild(li); }); });
    acaoDe(id, $("pop-acao"), true); $("pop-acao").hidden = d.length > 1 && n > 0;
    ver.hidden = !n; ver.textContent = ""; ver.appendChild(el("span", "", "Ver pedido")); ver.appendChild(el("b", "", brl(contar().t)));
  }
  // os textos vêm num arquivo só, buscado com a página parada: o produto abre já com tudo. Plano B: a página do próprio produto
  var fichas = null, buscando = null;
  function buscarFichas() { if (!buscando) buscando = fetch("/catalogo/fichas.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { fichas = j; return j; }).catch(function () { buscando = null; return {}; }); return buscando; }
  function lerFicha(id, por) {
    if (fichas && fichas[id]) return por(fichas[id]);
    buscarFichas().then(function (j) { if (j[id]) return por(j[id]); return fetch(prod[id].href).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { var f = new DOMParser().parseFromString(t, "text/html").getElementById("ficha-texto"); if (!f) throw 0; f.removeAttribute("id"); por(f.outerHTML); }); }).catch(function () { if (fichaDe === id) W.location.href = prod[id].href; });
  }
  W.addEventListener("load", function () { var c = W.navigator.connection; if (c && c.saveData) return; if (W.requestIdleCallback) W.requestIdleCallback(buscarFichas, { timeout: 2500 }); else W.setTimeout(buscarFichas, 900); });
  var naTabela = false;
  function aba(tabela) { var f = $("pop-ficha").querySelector(".ficha"), t = f && f.querySelector(".tab"); naTabela = tabela; $("aba-b").setAttribute("aria-pressed", String(!tabela)); $("aba-t").setAttribute("aria-pressed", String(tabela)); if (t) { t.open = tabela; f.classList.toggle("so-tab", tabela); } }
  function trocarAba(tabela) { var cx = $("pop").querySelector(".pedido-corpo"); aba(tabela); if (W.innerWidth < 760 || cx.scrollTop > $("abas").offsetTop) cx.scrollTo({ top: $("abas").offsetTop, behavior: calmo ? "auto" : "smooth" }); }
  // rolou a janela e as abas chegaram no topo: abrem espaço para o x
  $("pop").querySelector(".pedido-corpo").addEventListener("scroll", function () { $("pop").classList.toggle("preso", this.scrollTop > 40 && this.scrollTop >= $("abas").offsetTop - 3); }, { passive: true });
  $("aba-b").onclick = function () { trocarAba(false); }; $("aba-t").onclick = function () { trocarAba(true); };
  function abrirProduto(id) {
    var p = prod[id], im = $("pop-img"), g = new Image(), tx = $("pop-ficha"); fichaDe = id; $("t-pop").textContent = p.nome; $("pop-desc").textContent = p.desc;
    im.src = p.img; g.onload = function () { if (fichaDe === id) im.src = g.src; }; g.src = p.img.replace("-p.webp", "-g.webp");
    $("abas").hidden = tx.hidden = !p.href; tx.innerHTML = ESPERA; aba(false); if (p.href) lerFicha(id, function (h) { if (fichaDe === id) { tx.innerHTML = h; aba(naTabela); } });
    duvida($("pop-duvida"), "Tenho uma dúvida sobre este produto: " + p.nome + ".", p.nome); pintarProduto(); abrir("pop"); $("pop").querySelector(".pedido-corpo").scrollTop = 0;
    if (W.NF && W.NF.evento) W.NF.evento("ViewContent", "view_item", { content_name: p.nome, content_type: "product", content_ids: [id], value: p.preco / 100 });
  }
  D.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest(".p a[href^='/catalogo/']"); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
    ev.preventDefault(); abrirProduto(a.closest(".p").getAttribute("data-id"));
  });

  // ---- janelas. Cada uma aberta vale um "voltar" do celular: ele fecha a janela ou volta um passo, nunca tira a pessoa do catálogo ----
  var aberta = "", fundas = 0, pular = false, antes = null, calmo = !!(W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches);
  function empilhar() { try { W.history.pushState({ nf: fundas + 1 }, ""); fundas++; } catch (e) { fundas = 0; } }
  function resto(parado) { [].forEach.call(D.body.children, function (e) { if (e.id !== "fundo" && (e.getAttribute("class") || "").indexOf("pedido") !== 0) e.inert = parado; }); }
  function abrir(id) {
    if (aberta === id) return; var j = $(id);
    if (aberta) $(aberta).hidden = true; else { antes = D.activeElement; empilhar(); }
    aberta = id; if (id !== "pop") fichaDe = null; if (j.sai) j.sai.cancel(); j.hidden = false; $("fundo").hidden = false; D.documentElement.classList.add("aberto"); resto(true); j.querySelector(".fechar").focus({ preventScroll: true });
  }
  function sumir(j, de) {
    if (calmo || !j.animate) { j.hidden = true; j.style.transform = ""; return; }
    var cel = W.innerWidth < 760, meio = j.id === "pop", a = j.sai = j.animate([{ transform: cel ? "translateY(" + (de || 0) + "px)" : meio ? "translate(-50%,-50%)" : "none", opacity: 1 }, { transform: cel ? "translateY(100%)" : meio ? "translate(-50%,-48%)" : "translateX(100%)", opacity: cel ? 1 : 0 }], { duration: 170, easing: "ease-in" });
    // o relógio é a garantia: com a aba escondida a animação para no meio, e a janela não pode ficar presa na tela
    function fim() { if (j.sai !== a) return; j.sai = null; j.classList.remove("saindo"); j.style.transform = ""; if (aberta !== j.id) j.hidden = true; } j.classList.add("saindo"); a.onfinish = a.oncancel = fim; W.setTimeout(fim, 260);
  }
  function esconder(de) { var j = $(aberta); if (!j) return; aberta = ""; fichaDe = null; if (passo === 3) passo = 1; $("fundo").hidden = true; D.documentElement.classList.remove("aberto"); resto(false); sumir(j, de); if (antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); }
  function fechar(de) { if (!aberta) return; var n = fundas; fundas = 0; esconder(de); if (n) { pular = true; W.history.go(-n); } }
  W.addEventListener("popstate", function () {
    if (pular) { pular = false; return; } if (!aberta) return; fundas = Math.max(0, fundas - 1);
    if (aberta === "pedido" && passo === 2 && fundas) irPasso(1); else fechar();
  });
  function irPasso(n) { passo = n; pintar(); $("pedido").querySelector(".pedido-corpo").scrollTop = 0; }
  function verPedido() { tentou = false; irPasso(1); abrir("pedido"); $("pedido").querySelector(".pedido-corpo").scrollTop = 0; }
  $("barra").onclick = $("pop-ver").onclick = verPedido;
  D.querySelectorAll(".fechar").forEach(function (b) { b.onclick = function () { fechar(); }; }); $("fundo").onclick = $("mais-prod").onclick = function () { fechar(); };
  D.addEventListener("keydown", function (e) { if (e.key === "Escape" && aberta) fechar(); });
  $("continuar").onclick = function () { empilhar(); irPasso(2); }; $("voltar").onclick = function () { if (fundas > 1) W.history.back(); else irPasso(1); };
  // no celular, puxar a janela para baixo fecha, como nos aplicativos
  D.querySelectorAll(".pedido").forEach(function (j) {
    var a = j.querySelector(".alca"), y = null, d = 0, t = 0;
    a.addEventListener("pointerdown", function (e) { if (W.innerWidth >= 760) return; y = e.clientY; d = 0; t = e.timeStamp; try { a.setPointerCapture(e.pointerId); } catch (x) {} });
    a.addEventListener("pointermove", function (e) { if (y === null) return; d = Math.max(0, e.clientY - y); j.style.transform = "translateY(" + d + "px)"; });
    function solta(e) { if (y === null) return; y = null; if (d > 110 || (d > 30 && d / Math.max(1, e.timeStamp - t) > 0.5)) fechar(d); else j.style.transform = ""; }
    a.addEventListener("pointerup", solta); a.addEventListener("pointercancel", solta);
  });
  D.addEventListener("input", function (e) { if (e.target.closest && e.target.closest("#pedido")) { guardar(); guardarCliente(); pintarEntrega(); var s = contar(); pintarTotal(s, frete(s.t)); pintarEnvio(); esperarAviso(); } });
  var certeza = 0;
  $("limpar").onclick = function () {
    var b = $("limpar"), volta = function () { W.clearTimeout(certeza); certeza = 0; b.textContent = "Esvaziar pedido"; };
    if (!certeza) { b.textContent = "Toque de novo para esvaziar"; certeza = W.setTimeout(volta, 4000); return; }
    volta(); pedido = {}; ordem = []; $("obs").value = ""; guardar(); pintar();
  };
  // antes de abrir o WhatsApp, confere de novo o que a loja tem. Demorou mais de 2,5 s ou falhou: segue assim mesmo
  $("conferir").onclick = function () {
    tentou = true; pintarEnvio(); var e = erros(); if (e.length) { var c = $("cx-" + e[0][0]); c.scrollIntoView({ block: "center" }); var i = c.querySelector("input"); if (i) i.focus({ preventScroll: true }); return; }
    iniciou(); if (!C.api) return; var b = $("conferir"), r0 = b.querySelector("span"), t = r0.textContent, tinha = ordem.map(function (k) { return [k, nome(k)]; }), limite = 0, foi = false; b.disabled = true; r0.textContent = "Abrindo o WhatsApp...";
    function segue() {
      if (foi) return; foi = true; W.clearTimeout(limite); b.disabled = false; r0.textContent = t;
      var saiu = tinha.filter(function (x) { return ordem.indexOf(x[0]) < 0; }).map(function (x) { return x[1]; });
      if (saiu.length) { var a = saiu.join(" e ") + (saiu.length > 1 ? " acabaram agora na loja e saíram do pedido." : " acabou agora na loja e saiu do pedido."); $(ordem.length ? "e-geral" : "acabou").textContent = ordem.length ? a + " Confira e envie de novo." : a; return; }
      // pelo mesmo link de sempre: assim o clique no WhatsApp continua sendo contado e o lead nasce com a origem
      $("enviar").setAttribute("data-produto", resumo()); $("enviar").click();
    }
    limite = W.setTimeout(segue, 2500); Promise.resolve(atualizar()).then(segue, segue);
  };
  function atualizar() { if (!C.api) return; return fetch(C.api).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j) return; carregar(j.produtos); precos(); if (j.config) Object.keys(j.config).forEach(function (k) { C[k] = j.config[k]; }); ordem = ordem.filter(function (k) { if (item[k] && item[k].tem) return true; delete pedido[k]; return false; }); guardar(); pintar(); }).catch(function () {}); }

  // busca
  var inp = $("busca"), secs = D.querySelectorAll("main .cat"), info = $("busca-info"), vazio = $("busca-vazio");
  function semAcento(s) { return s.toLowerCase().normalize ? s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") : s.toLowerCase(); }
  var indice = []; D.querySelectorAll("main .cat .p").forEach(function (c) { indice.push([c, semAcento(c.getAttribute("data-busca") || "")]); });
  function buscar() {
    var termos = semAcento(inp.value).split(/\s+/).filter(Boolean), achou = 0;
    D.body.classList.toggle("buscando", termos.length > 0);
    indice.forEach(function (x) { var ok = termos.every(function (t) { return x[1].indexOf(t) >= 0; }); x[0].hidden = !ok; if (ok) achou++; });
    secs.forEach(function (s) { s.hidden = !s.querySelector(".p:not([hidden])"); });
    info.hidden = !termos.length || !achou; vazio.hidden = !termos.length || achou > 0;
    if (termos.length && achou) info.textContent = achou + (achou === 1 ? " produto encontrado" : " produtos encontrados");
  }
  inp.addEventListener("input", buscar);
  inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { inp.blur(); $("catalogo").scrollIntoView(); } });

  // categoria ativa na barra de categorias
  var chips = D.querySelectorAll(".chip"), alvos = [];
  chips.forEach(function (c) { var el = D.getElementById(c.getAttribute("href").slice(1)); if (el) alvos.push([c, el]); });
  var marcando = false;
  W.addEventListener("scroll", function () {
    if (marcando) return; marcando = true;
    W.requestAnimationFrame(function () {
      var atual = null, y = 130;
      alvos.forEach(function (a) { if (!a[1].hidden && a[1].getBoundingClientRect().top <= y) atual = a[0]; });
      chips.forEach(function (c) { var on = c === atual; if (on && !c.classList.contains("ativo")) { var p = c.parentNode; p.scrollLeft = c.offsetLeft - (p.clientWidth - c.offsetWidth) / 2; } c.classList.toggle("ativo", on); });
      marcando = false;
    });
  }, { passive: true });

  // rascunho (link de conferir antes de publicar)
  if (/--nfsuplementos\.netlify\.app$/.test(location.hostname)) { var av = el("p", "tira rascunho", "Rascunho para conferir antes de publicar. Não mande para cliente."); D.body.insertBefore(av, D.body.firstChild); }
  pintar(); atualizar(); W.setInterval(pintarEntrega, 60000);
  // o WhatsApp abriu no lugar da página e a pessoa voltou: mostra o caminho para enviar, em vez de um pedido vazio
  try { var nv = W.performance.getEntriesByType("navigation")[0], ja = W.sessionStorage.getItem(ENVIADO); if (ja && !ordem.length && nv && nv.type === "back_forward") { link = ja; irPasso(3); abrir("pedido"); } W.sessionStorage.removeItem(ENVIADO); } catch (e) {}
  if (/[?&]pedido=1/.test(location.search)) { try { W.history.replaceState(null, "", location.pathname + location.hash); } catch (e) {} if (ordem.length) verPedido(); }
})();
