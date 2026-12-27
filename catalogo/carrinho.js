/* NF Suplementos · loja (26/12/2026). O estoque vem do bloco #loja da página (retrato) e, com o ERP no ar, de /api/loja.
   Nunca mostra quantidade. Preço da página é só para o cliente ver: quem calcula de verdade é o servidor (nf_criar_pedido).
   O <a> de envio leva só um texto neutro no endereço: nome, telefone e rua NÃO podem ficar no href, porque o Tag Manager lê o
   href de todo clique e mandaria isso ao Google e ao Meta. O /js/nf-rastreio.js grava o clique (data-produto) e põe o código do
   visitante; aí a mensagem completa é montada e aberta por aqui. Sem emoji: pelo wa.me ele chega quebrado. */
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
  var cards = D.querySelectorAll(".p[data-id]");
  cards.forEach(function (c) { var id = c.getAttribute("data-id"), im = c.querySelector("img"); if (!prod[id]) prod[id] = { nome: c.getAttribute("data-nome"), preco: +c.getAttribute("data-preco"), de: +c.getAttribute("data-de") || 0, img: im ? im.getAttribute("src") : "", tem: false, itens: [] }; });
  carregar(L.produtos);
  function disp(s) { return prod[s].itens.filter(function (k) { return item[k].tem; }); }
  function nome(k) { var i = item[k]; return prod[i.slug].nome + (i.sabor ? " · " + i.sabor : ""); }
  // o preço do cartão acompanha o NF Finance: o menor entre os sabores que tem (ou entre todos, se acabou)
  function precos() {
    cards.forEach(function (c) {
      var p = prod[c.getAttribute("data-id")], m = c.querySelector(".p-preco"), v = p.itens.filter(function (k) { return item[k].tem; }); if (!v.length) v = p.itens;
      v = v.map(function (k) { return item[k].preco; }).filter(function (x) { return x > 0; }); if (!v.length || !m) return;
      p.preco = Math.min.apply(null, v); if (p.de && p.de <= p.preco) p.de = 0; m.textContent = "";
      if (p.de) m.appendChild(el("s", "", brl(p.de))); if (Math.max.apply(null, v) > p.preco) m.appendChild(el("small", "", "a partir de ")); m.appendChild(el("strong", "", brl(p.preco)));
    });
  }
  function mes(d) { return d ? d.slice(5, 7) + "/" + d.slice(0, 4) : ""; }

  var pedido = {}, ordem = [], passo = 1, tentou = false, ns = Math.random().toString(36).slice(2) + Date.now().toString(36);
  try { var sv = JSON.parse(W.localStorage.getItem(CHAVE) || "null"); if (sv && sv.itens) sv.itens.forEach(function (x) { if (item[x[0]] && item[x[0]].tem && x[1] > 0) { pedido[x[0]] = Math.min(50, x[1] | 0); ordem.push(x[0]); } }); if (sv && sv.obs) $("obs").value = String(sv.obs).slice(0, 200); } catch (e) {}
  var campos = ["nome", "tel", "cidade", "rua", "numero", "bairro", "ref", "troco"];
  try { var cl = JSON.parse(W.localStorage.getItem(CLI) || "null"); if (cl) campos.forEach(function (c) { if (cl[c] && c !== "troco") $("f-" + c).value = cl[c]; }); } catch (e) {}
  function guardar() { try { W.localStorage.setItem(CHAVE, JSON.stringify({ itens: ordem.map(function (k) { return [k, pedido[k]]; }), obs: $("obs").value })); } catch (e) {} }
  function guardarCliente() { var o = {}; campos.forEach(function (c) { o[c] = $("f-" + c).value; }); try { W.localStorage.setItem(CLI, JSON.stringify(o)); } catch (e) {} }
  function contar() { var n = 0, t = 0; ordem.forEach(function (k) { n += pedido[k]; t += pedido[k] * item[k].preco; }); return { n: n, t: t }; }
  function mudar(k, delta) {
    if (!item[k] || (delta > 0 && !item[k].tem)) return; var q = Math.min(50, (pedido[k] || 0) + delta);
    if (q <= 0) { delete pedido[k]; ordem = ordem.filter(function (x) { return x !== k; }); } else { if (!pedido[k]) ordem.push(k); pedido[k] = q; }
    guardar(); pintar(); if (delta > 0) pulsar($("barra"));
  }
  function pulsar(el) { if (!el) return; el.classList.remove("pulso"); void el.offsetWidth; el.classList.add("pulso"); }
  function el(tag, cls, txt) { var e = D.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function botoes(k) {
    var b = el("span", "qtd" + (pedido[k] ? " tem" : "")), q = pedido[k] || 0;
    var m = el("button", "menos", "−"), n = el("span", "n", q), a = el("button", "mais", "+"); m.type = a.type = "button"; m.disabled = !q;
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
    var falta = C.gratisAcima - s.t, cx = $("gratis"); cx.hidden = !s.n || fora(); cx.classList.toggle("ok", falta <= 0);
    $("gratis-t").textContent = falta <= 0 ? "Entrega grátis em Votuporanga liberada." : "Adicione mais " + brl(falta) + " e ganhe a entrega grátis em Votuporanga.";
    $("gratis-i").style.width = Math.min(100, Math.round(s.t / C.gratisAcima * 100)) + "%";
    var add = $("gratis-add"); add.textContent = "";
    if (falta > 0 && passo === 1) Object.keys(item).filter(function (k) { return item[k].tem && !pedido[k] && item[k].preco >= falta && item[k].slug.indexOf("nf-suplementos-") !== 0; }).sort(function (a, b) { return item[a].preco - item[b].preco; })
      .filter(function (k, i, v) { return v.findIndex(function (x) { return item[x].slug === item[k].slug; }) === i; }).slice(0, 2).forEach(function (k) { var b = el("button", "", "+ " + nome(k) + " · " + brl(item[k].preco)); b.type = "button"; b.onclick = function () { mudar(k, 1); }; add.appendChild(b); });
  }

  // ---- fechamento ----
  function v(c) { return $("f-" + c).value.replace(/\s+/g, " ").trim(); }
  function forma() { var r = D.querySelector("input[name=forma]:checked"); return r ? r.value : ""; }
  function tel() { var d = v("tel").replace(/\D/g, ""); if (d.length > 11 && d.indexOf("55") === 0) d = d.slice(2); return /^[1-9]\d9\d{8}$/.test(d) || /^[1-9]\d[2-9]\d{7}$/.test(d) ? d : ""; }
  function erros() { var e = []; if (v("nome").length < 2) e.push(["nome", "Escreva o seu nome"]); if (!tel()) e.push(["tel", "Confira o WhatsApp com DDD"]); if (v("rua").length < 3) e.push(["rua", "Escreva a rua"]); if (!v("numero")) e.push(["numero", "Falta o número"]); if (fora() && v("bairro").length < 2) e.push(["bairro", "Escreva a cidade e o bairro"]); if (!forma()) e.push(["forma", "Escolha como vai pagar"]); return e; }
  function limpo(t) { return String(t).replace(/[^\S\n]+/g, " ").replace(/[\u2190-\u2BFF\uFE0F\u200D\uD800-\uDFFF®©™]/g, "").replace(/[*_~`]/g, "").trim(); }
  function mensagem(numero) {
    var s = contar(), f = frete(s.t), p = prox(), l = ["Olá! Quero fazer este pedido pelo catálogo" + (numero ? " (nº " + numero + ")" : "") + ":", ""];
    ordem.forEach(function (k) { l.push("• *" + pedido[k] + "x " + limpo(nome(k)) + "*", "  " + brl(pedido[k] * item[k].preco) + (item[k].vence ? " (validade " + mes(item[k].vence) + ")" : "")); });
    l.push("", "Produtos: " + brl(s.t), "Entrega: " + f.txt, "*Total: " + brl(s.t + f.v) + (f.comb ? " + entrega" : "") + "*", "");
    l.push("*Entrega:* " + (fora() ? "a combinar" : p ? p.texto : "a combinar"), "*Endereço:* " + limpo(v("rua")) + ", " + limpo(v("numero")) + (v("bairro") ? ", " + limpo(v("bairro")) : "") + (fora() ? "" : ", Votuporanga")); if (v("ref")) l.push("*Referência:* " + limpo(v("ref")));
    var fm = C.formas.filter(function (x) { return x[0] === forma(); })[0]; l.push("*Pagamento:* " + (fm ? fm[1] : "") + (forma() === "dinheiro" && v("troco") ? ", troco para " + limpo(v("troco")) : ""));
    l.push("*Nome:* " + limpo(v("nome")), "*WhatsApp:* " + tel().replace(/^(\d\d)(\d{4,5})(\d{4})$/, "($1) $2-$3")); var o = limpo($("obs").value).trim(); if (o) l.push("*Observação:* " + o); return l.join("\n");
  }
  function resumo() { return ("pedido: " + ordem.map(function (k) { return pedido[k] + "x " + nome(k); }).join(" + ")).slice(0, 88); }
  function pintarEnvio() {
    var a = $("enviar"), ok = passo === 2 && !erros().length && !C.api; a.hidden = !ok; $("conferir").hidden = passo !== 2 || ok; $("continuar").hidden = passo !== 1;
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
  var nPedido = "";   // o numero que o NF Finance devolveu para este pedido
  // endereço com a mensagem inteira, montado só na hora do clique; o código invisível do rastreio vai depois da 1a palavra
  function zap(numero) { var h = "", m = ""; try { h = decodeURIComponent($("enviar").getAttribute("href")); m = (h.match(/[\u200b\u200c\u2060]+/) || [""])[0]; } catch (e) {} return "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(mensagem(numero).replace(/^(\S+)/, "$1" + m)); }
  $("enviar").addEventListener("click", function (ev) { ev.preventDefault(); iniciou(); var u = zap(nPedido), j = W.open(u, "_blank"); if (j) { try { j.opener = null; } catch (e) {} } else W.location.href = u; });
  // camiseta tem tamanho, o resto tem sabor
  function tipo(id) { return prod[id].itens.every(function (k) { return /^Tamanho/.test(item[k].sabor || ""); }) ? "tamanho" : "sabor"; }
  // o botao de comprar, igual no cartao e no pop-up da ficha
  function acaoDe(id, pe) {
      var d = disp(id), n = prod[id].itens.reduce(function (t, k) { return t + (pedido[k] || 0); }, 0); pe.textContent = "";
      if (!d.length) { var w = el("a", "avise", "Me avise quando chegar"); w.target = "_blank"; w.rel = "noopener"; w.href = "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent("Olá! Me avisa quando chegar: " + prod[id].nome + "?"); w.setAttribute("data-produto", "avise: " + prod[id].nome.slice(0, 80)); pe.appendChild(w); }
      else if (d.length === 1 && n) pe.appendChild(botoes(d[0]));
      else { var b = el("button", "por" + (n ? " tem" : ""), d.length === 1 ? "Adicionar" : n ? n + " no pedido · " + tipo(id) + (tipo(id) === "sabor" ? "es" : "s") : "Escolher " + tipo(id)); b.type = "button"; b.setAttribute("aria-label", b.textContent + ": " + prod[id].nome); b.onclick = d.length === 1 ? function () { mudar(d[0], 1); } : function () { abrirSabores(id); }; pe.appendChild(b); }
  }
  function pintar() {
    var s = contar(), f = frete(s.t);
    cards.forEach(function (c) { var id = c.getAttribute("data-id"); c.classList.toggle("esgotado", !disp(id).length); acaoDe(id, c.querySelector("[data-acao]")); });
    if (fichaDe) acaoDe(fichaDe, $("pop-acao"));
    $("barra").hidden = !s.n; $("barra-n").textContent = s.n; $("barra-v").textContent = brl(s.t);
    var ul = $("itens"); ul.textContent = "";
    ordem.forEach(function (k) { var li = el("li"), m = el("span", "mini"), im = el("img"); im.alt = ""; im.loading = "lazy"; im.src = prod[item[k].slug].img; m.appendChild(im); li.appendChild(m); li.appendChild(el("span", "nm", nome(k))); li.appendChild(el("span", "vl", brl(pedido[k] * item[k].preco))); li.appendChild(el("span", "un", brl(item[k].preco) + " cada" + (item[k].vence ? " · vale até " + mes(item[k].vence) : ""))); li.appendChild(botoes(k)); ul.appendChild(li); });
    if (!s.n) passo = 1; $("pedido-vazio").hidden = !!s.n; $("passo1").hidden = passo !== 1; $("passo2").hidden = passo !== 2; $("obs-caixa").hidden = !s.n; $("pedido-pe").hidden = !s.n; $("voltar").hidden = passo !== 2; $("t-pedido").textContent = passo === 1 ? "Seu pedido" : "Entrega e pagamento";
    $("lin-prod").textContent = brl(s.t); $("lin-frete").textContent = f.txt; $("total").textContent = brl(s.t + f.v); pintarEntrega(); pintarEnvio(); if (!$("sabores").hidden && saborDe) listarSabores();
  }

  // ---- sabores ----
  var saborDe = null, antes = null;
  var TAM = ["PP", "P", "M", "G", "GG", "XG"];
  function listarSabores() { var p = prod[saborDe], ul = $("sab-lista"), t0 = function (k) { return TAM.indexOf((item[k].sabor || "").replace("Tamanho ", "")); }; if (tipo(saborDe) === "tamanho") p.itens.sort(function (a, b) { return t0(a) - t0(b); }); $("t-sabores").textContent = p.nome; $("sab-img").src = p.img; ul.textContent = ""; p.itens.forEach(function (k) { var i = item[k], li = el("li", i.tem ? "" : "sem"), t = el("span", "sab-n", i.sabor || p.nome); li.appendChild(t); li.appendChild(el("span", "sab-p", i.tem ? brl(i.preco) + (i.vence ? " · vale até " + mes(i.vence) : "") : "Esgotado")); if (i.tem) li.appendChild(botoes(k)); ul.appendChild(li); }); }
  // ---- pop-up da ficha: o texto mora na pagina do produto; o catalogo so busca quando a pessoa abre, e guarda ----
  var fichaDe = null, guardadas = {};
  function abrirFicha(id, href) {
    var p = prod[id], corpo = $("pop-ficha"), nd = disp(id).length, sab = p.itens.filter(function (k) { return item[k].tem && item[k].sabor; }).map(function (k) { return item[k].sabor; });
    fichaDe = id; $("t-pop").textContent = p.nome; $("pop-img").src = p.img; $("pop-preco").textContent = brl(p.preco); if (p.de) $("pop-preco").insertBefore(el("s", "", brl(p.de)), $("pop-preco").firstChild); $("pop-info").textContent = !nd ? "Esgotado no momento" : sab.length ? sab.join(", ") : "Pronta entrega";
    acaoDe(id, $("pop-acao")); corpo.textContent = "Carregando...";
    var por = function (h) { if (fichaDe !== id) return; corpo.innerHTML = h; rotTab(false); };
    if (guardadas[id]) por(guardadas[id]);
    else fetch(href).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { var f = new DOMParser().parseFromString(t, "text/html").getElementById("ficha-texto"); if (!f) throw 0; f.removeAttribute("id"); guardadas[id] = f.outerHTML; por(guardadas[id]); }).catch(function () { W.location.href = href; });
    abrirDlg("pop"); $("pop").querySelector(".pedido-corpo").scrollTop = 0;
    try { W.history.pushState({ nfFicha: 1 }, ""); } catch (e) {}
    if (W.NF && W.NF.evento) W.NF.evento("ViewContent", "view_item", { content_name: p.nome, content_type: "product", content_ids: [id], value: p.preco / 100 });
  }
  // a tabela fica a um toque: botao fixo no pe do pop-up, do lado do adicionar. Toca de novo e volta para os beneficios.
  function rotTab(vendo) { $("pop-tab").textContent = vendo ? "Ver benefícios" : "Ver tabela nutricional"; $("pop-tab").setAttribute("aria-pressed", String(vendo)); }
  $("pop-tab").onclick = function () {
    var d = $("pop-ficha").querySelector(".tab"), caixa = $("pop").querySelector(".pedido-corpo"); if (!d) return; d.open = !d.open; rotTab(d.open); d.parentNode.classList.toggle("so-tab", d.open); caixa.scrollTop = 0;
  };
  D.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest(".p a[href^='/catalogo/']"); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
    ev.preventDefault(); abrirFicha(a.closest(".p").getAttribute("data-id"), a.getAttribute("href"));
  });
  W.addEventListener("popstate", function () { if (fichaDe) fechar(true); });   // o voltar do celular fecha o pop-up, nao sai do catalogo
  function abrirDlg(id) { antes = D.activeElement; $("fundo").hidden = false; $(id).hidden = false; D.body.classList.add("aberto"); $(id).querySelector(".fechar").focus(); }
  function abrirSabores(id) { if (fichaDe) fechar(); saborDe = id; listarSabores(); abrirDlg("sabores"); }
  function fechar(voltou) {
    if (fichaDe) { fichaDe = null; $("pop").hidden = true; if (voltou !== true && W.history.state && W.history.state.nfFicha) W.history.back(); }
    $("fundo").hidden = true; $("pedido").hidden = true; $("sabores").hidden = true; saborDe = null; D.body.classList.remove("aberto"); if (antes && antes.isConnected && antes.focus) antes.focus(); }
  $("barra").onclick = function () { passo = 1; tentou = false; pintar(); abrirDlg("pedido"); };
  D.querySelectorAll(".fechar").forEach(function (b) { b.onclick = function () { fechar(); }; }); $("fundo").onclick = $("sab-ok").onclick = function () { fechar(); };
  D.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("fundo").hidden) fechar(); });
  $("continuar").onclick = function () { passo = 2; pintar(); D.querySelector(".pedido-corpo").scrollTop = 0; }; $("voltar").onclick = function () { passo = 1; pintar(); };
  D.addEventListener("input", function (e) { if (e.target.closest && e.target.closest("#pedido")) { guardar(); guardarCliente(); pintarEntrega(); var s = contar(), f = frete(s.t); $("lin-frete").textContent = f.txt; $("total").textContent = brl(s.t + f.v); pintarEnvio(); } });
  $("limpar").onclick = function () { pedido = {}; ordem = []; $("obs").value = ""; guardar(); pintar(); };
  // com o ERP no ar o pedido é gravado antes de abrir o WhatsApp; se a loja não responder, segue como mensagem, sem número
  $("conferir").onclick = function () {
    tentou = true; pintarEnvio(); var e = erros(); if (e.length) { var c = $("cx-" + e[0][0]); c.scrollIntoView({ block: "center" }); var i = c.querySelector("input"); if (i) i.focus({ preventScroll: true }); return; }
    iniciou(); if (!C.api) return; var b = $("conferir"), t = b.textContent; b.disabled = true; b.textContent = "Enviando...";
    // pelo mesmo link de sempre: assim o clique no WhatsApp continua sendo contado e o lead nasce com a origem
    var ir = function (n) { b.disabled = false; b.textContent = t; nPedido = n || ""; $("enviar").setAttribute("data-produto", resumo()); $("enviar").click(); };
    var f = forma(), corpo = { chave: ns, canal: "site", cliente: { nome: v("nome"), telefone: tel() }, entrega: { tipo: "entrega", cidade: fora() ? "outra" : "Votuporanga", rua: v("rua"), numero: v("numero"), bairro: v("bairro"), referencia: v("ref"), previsao: (prox() || {}).dia }, pagamento: { forma: f, quando: f === "pix" || f === "link" ? "antes" : "na_entrega", troco: v("troco") }, observacao: $("obs").value, itens: ordem.map(function (k) { return { id: item[k].id, quantidade: pedido[k] }; }) };
    fetch(C.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }).then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (r) { if (r.s === 200) return ir(r.j.numero); if (r.s === 409) { b.disabled = false; b.textContent = t; return Promise.resolve(atualizar()).then(function () { $("e-geral").textContent = r.j.recado + " Confira o pedido e envie de novo."; }); } ir(); }).catch(function () { ir(); });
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

  pintar(); atualizar(); W.setInterval(pintarEntrega, 60000);
  if (/[?&]pedido=1/.test(location.search) && ordem.length) { abrirDlg("pedido"); try { W.history.replaceState(null, "", location.pathname + location.hash); } catch (e) {} }
})();
