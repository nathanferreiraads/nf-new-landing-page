/* NF Suplementos · próxima entrega. Usado pela página e pela função do servidor. Horário sempre de São Paulo. */
(function (raiz) {
  "use strict";
  var DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  function partes(agora) {
    var p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(agora).forEach(function (x) { p[x.type] = x.value; });
    return { dia: p.year + "-" + p.month + "-" + p.day, min: (+p.hour) * 60 + (+p.minute) };
  }
  function soma(dia, n) { var d = new Date(dia + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function minutos(h) { var a = String(h).split(":"); return (+a[0]) * 60 + (+a[1] || 0); }
  // cfg.entregas: [{dias:[1..5], corte:"14:00", janela:"das 14h às 15h30"}], na ordem do dia. cfg.feriados: ["2026-12-25"]
  function proximaEntrega(cfg, agora) {
    var h = partes(agora || new Date()), fer = cfg.feriados || [], jan = cfg.entregas || [];
    for (var n = 0; n < 30; n++) {
      var dia = soma(h.dia, n), sem = new Date(dia + "T12:00:00Z").getUTCDay(); if (fer.indexOf(dia) >= 0) continue;
      for (var i = 0; i < jan.length; i++) {
        if (jan[i].dias.indexOf(sem) < 0) continue; var corte = minutos(jan[i].corte); if (n === 0 && h.min >= corte) continue;
        var dm = dia.slice(8) + "/" + dia.slice(5, 7), quando = n === 0 ? "hoje" : n === 1 ? "amanhã" : DIAS[sem];
        return { dia: dia, hoje: n === 0, quando: quando, data: dm, janela: jan[i].janela, faltam: n === 0 ? corte - h.min : null, corte: jan[i].corte.replace(/:00$/, "h").replace(":", "h"),
          texto: quando + (n === 0 ? "" : ", " + dm) + ", " + jan[i].janela };
      }
    }
    return null;
  }
  raiz.nfProximaEntrega = proximaEntrega; if (typeof module !== "undefined" && module.exports) module.exports = proximaEntrega;
})(typeof window !== "undefined" ? window : globalThis);
