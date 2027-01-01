/* Ela acenando no canto do site (fase 1 da T146, 01/01/2027). O toque abre o WhatsApp da loja, com a equipe: por isso o texto não fala em Lia nem em
   resposta na hora. Regras que vieram da revisão do plano, conferidas por tools/loja/boneca.test.mjs:
   - chega 4 s depois da página pronta, ou na primeira rolada; o balão some em 6 s e ela vira um círculo; uma vez por visita
   - com a barra "Ver pedido" na tela, fica acima dela e já como círculo; com janela aberta (.aberto), some
   - o x fecha o aceno por 7 dias; o círculo fica
   Na bio ela está no próprio HTML, em cima do botão verde. Na landing page não entra: lá já existe o botão fixo do WhatsApp. */
(function () {
  "use strict";
  var W = window, D = document, CHAVE = "nf_boneca", DIAS = 7 * 864e5, ESPERA = 4000, FALA = 6000, caixa = null;
  if (W.__nfBoneca || /^\/(bio|landing-page)(\/|$)/.test(location.pathname)) return; W.__nfBoneca = 1;
  function ler(s, k) { try { return W[s].getItem(k); } catch (e) { return null; } }
  function gravar(s, k, v) { try { W[s].setItem(k, v); } catch (e) {} }
  function mensagem() {
    var p = D.documentElement.getAttribute("data-nf-produto");
    if (p) return "Olá! Tenho uma dúvida sobre: " + p + ".";
    return /^\/blog/.test(location.pathname) ? "Olá! Li o blog e queria uma ajuda para escolher." : "Olá! Vim pelo site e queria uma ajuda para escolher.";
  }
  var CSS = "#nf-boneca{position:fixed;z-index:39;right:max(12px,env(safe-area-inset-right));bottom:var(--nfb,max(14px,env(safe-area-inset-bottom)));pointer-events:none;font-size:15px;line-height:1.3}" +
    "#nf-boneca a{pointer-events:auto;display:flex;align-items:flex-end;text-decoration:none;color:#0A1033;-webkit-tap-highlight-color:transparent}" +
    "#nf-boneca .fala{max-width:186px;margin:0 -6px 52px 0;padding:10px 30px 11px 13px;background:#fff;border:2px solid #0024FF;border-radius:16px 16px 4px 16px;box-shadow:0 8px 22px rgba(6,10,34,.22)}#nf-boneca .fala b{display:block}" +
    "#nf-boneca .corpo{position:relative;flex:none;width:124px;height:124px;display:block}#nf-boneca img{position:absolute;inset:0;width:100%;height:100%;max-width:none}#nf-boneca .b{opacity:0}" +
    "#nf-boneca button{pointer-events:auto;position:absolute;right:120px;top:-7px;width:44px;height:44px;border:0;background:none;color:#4A5478;font:600 20px/1 inherit;cursor:pointer;padding:0}" +
    "#nf-boneca:not(.so){bottom:0}#nf-boneca .zap{display:none}.aberto #nf-boneca{visibility:hidden}" +
    "#nf-boneca.so .fala,#nf-boneca.so button{display:none}#nf-boneca.so .corpo{width:60px;height:60px;border-radius:50%;background:#FCFF02;box-shadow:0 6px 18px rgba(6,10,34,.3),0 0 0 2px #0024FF;overflow:hidden}" +
    "#nf-boneca.so img{inset:auto;width:128px;height:128px;left:-44px;top:2px}#nf-boneca.so .zap{display:grid;place-items:center;position:absolute;right:-3px;bottom:-3px;width:23px;height:23px;border-radius:50%;background:#128C4B;border:2px solid #fff;color:#fff}#nf-boneca .zap svg{width:12px;height:12px}" +
    "#nf-boneca a:focus-visible,#nf-boneca button:focus-visible{outline:3px solid #0024FF;outline-offset:3px;border-radius:12px}" +
    "@media (prefers-reduced-motion:no-preference){#nf-boneca{transition:bottom .2s ease-out;animation:nfb-sobe .35s ease-out}#nf-boneca:not(.so) .a{animation:nfb-a .56s steps(1) 7}#nf-boneca:not(.so) .b{animation:nfb-b .56s steps(1) 7}}" +
    "@keyframes nfb-sobe{from{transform:translateY(40px);opacity:0}}@keyframes nfb-a{0%{opacity:1}50%{opacity:0}}@keyframes nfb-b{0%{opacity:0}50%{opacity:1}}@media print{#nf-boneca{display:none}}";
  function encolher() { if (caixa) caixa.classList.add("so"); }
  // a barra do pedido ocupa o pé da tela no celular: ela sobe e vira círculo. No computador a barra é estreita e fica no meio
  function ajustar() {
    var b = D.getElementById("barra"); if (!caixa) return; if (!b || b.hidden) { caixa.style.removeProperty("--nfb"); return; }
    encolher(); var r = b.getBoundingClientRect(); if (!r.height) return;
    if (r.right > D.documentElement.clientWidth - 90) caixa.style.setProperty("--nfb", Math.round(W.innerHeight - r.top + 12) + "px"); else caixa.style.removeProperty("--nfb");
  }
  function chegar() {
    if (caixa) return; W.removeEventListener("scroll", rolou);
    var st = D.createElement("style"); st.textContent = CSS; D.head.appendChild(st);
    caixa = D.createElement("div"); caixa.id = "nf-boneca";
    if (Date.now() - Number(ler("localStorage", CHAVE) || 0) < DIAS || ler("sessionStorage", CHAVE)) encolher();
    caixa.innerHTML = '<a target="_blank" rel="noopener" data-produto="Ela acenando" aria-label="Tire sua dúvida ou faça seu pedido pelo WhatsApp"><span class="fala"><b>Oi! 👋</b>Tire sua dúvida ou peça pelo WhatsApp</span><span class="corpo"><img class="a" alt="" width="330" height="330" src="/assets/ela/acena-1.webp"><img class="b" alt="" width="330" height="330" src="/assets/ela/acena-2.webp"></span><span class="zap" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.607zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg></span></a><button type="button" aria-label="Fechar o aviso">×</button>';
    var a = caixa.querySelector("a"); a.href = "https://wa.me/5517997587526?text=" + encodeURIComponent(mensagem()); try { if (W.NF && W.NF.decorar) W.NF.decorar(a); } catch (e) {}
    caixa.querySelector("button").onclick = function () { gravar("localStorage", CHAVE, String(Date.now())); encolher(); };
    gravar("sessionStorage", CHAVE, "1"); D.body.appendChild(caixa); ajustar(); W.setTimeout(encolher, FALA);
    var b = D.getElementById("barra"); if (b) { if (W.MutationObserver) new MutationObserver(ajustar).observe(b, { attributes: true, attributeFilter: ["hidden"] }); if (W.ResizeObserver) new ResizeObserver(ajustar).observe(b); }
    W.addEventListener("resize", ajustar);
  }
  function rolou() { if (W.pageYOffset > 160) chegar(); }
  function armar() { W.setTimeout(chegar, ESPERA); W.addEventListener("scroll", rolou, { passive: true }); }
  if (D.readyState === "complete") armar(); else W.addEventListener("load", armar);
})();
