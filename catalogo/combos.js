/* NF Suplementos · carrossel dos combos de fim de ano (13/12/2026)
   Ao carregar, os combos entram deslizando e o carrossel anda sozinho, devagar, mostrando que tem mais combos ao lado.
   Parou de andar quando a pessoa toca, arrasta, usa a seta ou passa o mouse; volta depois de 8 s sem mexer.
   Quem pede menos movimento no celular (reduzir movimento) nao ve nada andando sozinho. */
(function () {
  "use strict";
  var caixa = document.querySelector(".combos"), t = document.getElementById("trilho"), pts = document.getElementById("pontos");
  if (!caixa || !t) return;
  var cards = t.querySelectorAll(".p-combo"), n = cards.length, calmo = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (var i = 0; i < n; i++) pts.appendChild(document.createElement("span"));
  function atual() { var x = t.scrollLeft, m = 0, d = 1e9; for (var i = 0; i < n; i++) { var e = Math.abs(cards[i].offsetLeft - t.offsetLeft - x); if (e < d) { d = e; m = i; } } return m; }
  function pintar() { var a = atual(); for (var i = 0; i < n; i++) pts.children[i].classList.toggle("on", i === a); }
  function ir(i) { i = (i + n) % n; t.scrollTo({ left: cards[i].offsetLeft - t.offsetLeft, behavior: calmo ? "auto" : "smooth" }); }
  var parado = 0, timer = null;
  function parar() { parado = Date.now(); }
  ["pointerdown", "touchstart", "wheel", "mouseenter", "focusin"].forEach(function (ev) { t.addEventListener(ev, parar, { passive: true }); });
  caixa.querySelectorAll(".seta").forEach(function (b) { b.addEventListener("click", function () { parar(); ir(atual() + parseInt(b.getAttribute("data-dir"), 10)); }); });
  t.addEventListener("scroll", function () { window.requestAnimationFrame(pintar); }, { passive: true });
  function andar() { if (document.hidden || Date.now() - parado < 8000) return; var r = t.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return; ir(atual() + 1); }
  function comecar() { caixa.classList.add("entrou"); pintar(); if (!calmo && n > 1) timer = setInterval(andar, 3500); }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(comecar, 300); } }, { threshold: 0.25 });
    io.observe(caixa);
  } else comecar();
})();

/* banners do topo (23/12/2026): passam sozinhos a cada 4,5 s, param quando a pessoa mexe */
(function () {
  "use strict";
  var t = document.getElementById("bn-trilho"), pts = document.getElementById("bn-pontos"); if (!t) return;
  var n = t.children.length, parado = 0, calmo = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (var i = 0; i < n; i++) pts.appendChild(document.createElement("span"));
  function atual() { return Math.round(t.scrollLeft / t.clientWidth); }
  function pintar() { var a = atual(); for (var i = 0; i < n; i++) pts.children[i].classList.toggle("on", i === a); }
  ["pointerdown", "touchstart", "wheel", "focusin"].forEach(function (ev) { t.addEventListener(ev, function () { parado = Date.now(); }, { passive: true }); });
  t.addEventListener("scroll", function () { window.requestAnimationFrame(pintar); }, { passive: true });
  if (!calmo) setInterval(function () { if (document.hidden || Date.now() - parado < 8000 || window.scrollY > t.offsetHeight) return; t.scrollTo({ left: ((atual() + 1) % n) * t.clientWidth, behavior: "smooth" }); }, 4500);
  pintar();
})();
