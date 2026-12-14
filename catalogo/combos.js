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
  // ao abrir: a pagina desce devagar ate as ofertas, se a pessoa ainda nao rolou e nao veio por um link com #
  if (!calmo && !location.hash) setTimeout(function () {
    if (window.scrollY > 40) return;
    var alvo = document.getElementById("ofertas"); if (!alvo) return;
    var fim = alvo.getBoundingClientRect().top + window.scrollY - 128; if (fim <= 0) return; var ini = window.scrollY, t0 = null, dur = 1600;
    var mexeu = false; ["wheel", "touchstart", "keydown"].forEach(function (ev) { window.addEventListener(ev, function () { mexeu = true; }, { once: true, passive: true }); });
    (function passo(ts) { if (mexeu) return; if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      window.scrollTo({ top: ini + (fim - ini) * e, behavior: "instant" }); if (k < 1) requestAnimationFrame(passo); })(performance.now());
  }, 1500);
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(comecar, 300); } }, { threshold: 0.25 });
    io.observe(caixa);
  } else comecar();
})();
