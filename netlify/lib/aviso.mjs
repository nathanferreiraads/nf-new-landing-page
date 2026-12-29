// O aviso que a Lia conta ao oferecer o item: a promoção com a frase pronta (ela já inverteu "de 95 por 90,25") e a validade curta.
const real = (v) => "R$ " + Number(v).toFixed(2).replace(".", ",");
export const avisoDoItem = (i) => [
  i.promo != null && Number(i.promo) < Number(i.preco) ? `Em promoção: de ${real(i.preco)} por ${real(i.promo)}, enquanto durar` : "",
  i.vence_em ? "Validade: " + i.vence_em.split("-").reverse().join("/") : "",
].filter(Boolean).join(". ") || undefined;
