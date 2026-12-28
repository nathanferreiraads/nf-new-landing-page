/* NF Suplementos · página de um produto (26/12/2026). Escolhe sabor e quantidade e põe no MESMO pedido do catálogo (nf_loja_v2);
   o fechamento é lá (/?pedido=1). Preço e estoque: retrato da página e, com o ERP no ar, /api/loja. */
(function () {
  "use strict";
  var D = document, W = window, CHAVE = "nf_loja_v2", $ = function (i) { return D.getElementById(i); };
  var L = JSON.parse($("loja").textContent), C = L.config, itens = L.itens, sel = -1, qtd = 1, acao = $("acao");
  function brl(v) { return "R$ " + Number(v).toFixed(2).replace(".", ","); }
  function el(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === "button") e.type = "button"; return e; }
  function tem() { return itens.some(function (i) { return i.tem; }); }
  function chave(i) { return L.id + "|" + (i.sabor || ""); }
  function ler() { try { var s = JSON.parse(W.localStorage.getItem(CHAVE) || "null"); return s && s.itens ? s : { itens: [], obs: "" }; } catch (e) { return { itens: [], obs: "" }; } }
  function por() {
    var s = ler(), k = chave(itens[sel]), a = s.itens.filter(function (x) { return x[0] === k; })[0];
    if (a) a[1] = Math.min(50, a[1] + qtd); else s.itens.push([k, qtd]);
    try { W.localStorage.setItem(CHAVE, JSON.stringify(s)); } catch (e) { return false; } return true;
  }
  // o preço acompanha o NF Finance: o do sabor escolhido ou, antes da escolha, o menor entre os que tem
  function preco() {
    var p = D.querySelector(".preco strong"), v = itens.filter(function (i) { return i.tem; }); if (!v.length) v = itens;
    v = v.map(function (i) { return Number(i.preco); }).filter(function (x) { return x > 0; }); if (!p || !v.length) return;
    var m = Math.min.apply(null, v), cx = p.parentNode, de = Number(cx.getAttribute("data-de")) || 0, s = cx.querySelector("s"), agora = sel >= 0 && Number(itens[sel].preco) > 0 ? Number(itens[sel].preco) : m;
    if (de > agora) { if (!s) { s = el("s"); cx.insertBefore(s, cx.firstChild); } s.textContent = brl(de); } else if (s) cx.removeChild(s);   // preço normal riscado, só quando está menor
    var ap = cx.querySelector("small"), varia = !(sel >= 0 && Number(itens[sel].preco) > 0) && Math.max.apply(null, v) > m; if (ap && !varia) cx.removeChild(ap); if (varia && !ap) { ap = el("small", "", "a partir de"); cx.insertBefore(ap, p); }
    p.textContent = brl(agora);
  }
  function pintar() {
    acao.textContent = ""; preco();
    if (!tem()) { var w = el("a", "avise", "Me avise quando chegar"); w.target = "_blank"; w.rel = "noopener"; w.href = "https://wa.me/5517997587526?text=" + encodeURIComponent("Olá! Me avisa quando chegar: " + L.nome + "?"); w.setAttribute("data-produto", "avise: " + L.nome.slice(0, 80)); acao.appendChild(w); return; }
    var vivos = itens.filter(function (i) { return i.tem; }); if (sel < 0 && vivos.length === 1) sel = itens.indexOf(vivos[0]); preco();
    if (itens.some(function (i) { return i.sabor; })) {
      acao.appendChild(el("p", "rot", sel < 0 ? "Escolha o sabor" : "Sabor: " + itens[sel].sabor)); var o = el("div", "op");
      itens.forEach(function (i, n) { var b = el("button", "", i.sabor || L.nome); b.disabled = !i.tem; b.setAttribute("aria-pressed", String(n === sel)); if (!i.tem) b.title = "Esgotado"; b.onclick = function () { sel = n; pintar(); }; o.appendChild(b); }); acao.appendChild(o);
    }
    if (sel >= 0 && itens[sel].vence_em) acao.appendChild(el("p", "sabs", "Validade: " + itens[sel].vence_em.slice(5, 7) + "/" + itens[sel].vence_em.slice(0, 4)));
    var l = el("div", "linha-c"), q = el("div", "qtd"), m = el("button", "", "−"), n = el("span", "", qtd), a = el("button", "", "+"), b = el("button", "add", "Adicionar ao pedido");
    m.setAttribute("aria-label", "Tirar um"); a.setAttribute("aria-label", "Mais um"); m.onclick = function () { qtd = Math.max(1, qtd - 1); n.textContent = qtd; }; a.onclick = function () { qtd = Math.min(50, qtd + 1); n.textContent = qtd; };
    b.onclick = function () {
      if (sel < 0) { var r = acao.querySelector(".rot"); r.textContent = "Escolha um sabor para continuar"; r.style.color = "#B42318"; acao.querySelector(".op button:not(:disabled)").focus(); return; }
      if (!por()) { W.location.href = "/#pronta-entrega"; return; }
      pintar(); var ok = el("p", "ok", "No pedido: " + qtd + "x " + L.nome + (itens[sel].sabor ? " · " + itens[sel].sabor : "") + ". "), f = el("a", "", "Fechar pedido"), v = el("a", "", "Continuar comprando"); f.href = "/?pedido=1"; v.href = "/";
      ok.setAttribute("role", "status"); ok.appendChild(f); ok.appendChild(D.createTextNode(" ou ")); ok.appendChild(v); acao.appendChild(ok); qtd = 1; acao.querySelector(".qtd span").textContent = 1; f.focus({ preventScroll: true });
    };
    q.appendChild(m); q.appendChild(n); q.appendChild(a); l.appendChild(q); l.appendChild(b); acao.appendChild(l);
  }
  function entrega() {
    var p = W.nfProximaEntrega && W.nfProximaEntrega(C, new Date()); if (!p || !tem()) return;
    $("entrega").textContent = (p.hoje ? "Peça até as " + p.corte + " e receba hoje, " + p.janela : "Próxima entrega em Votuporanga: " + p.texto) + (C.gratisAcima ? ". Grátis a partir de R$ " + (C.gratisAcima / 100) + "." : ". Entrega grátis.");
  }
  pintar(); entrega(); W.setInterval(entrega, 60000);
  if (C.api) fetch(C.api).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j || !j.produtos[L.id]) return; itens = j.produtos[L.id].itens; if (j.config) Object.keys(j.config).forEach(function (k) { C[k] = j.config[k]; }); sel = -1; pintar(); entrega(); }).catch(function () {});
})();
