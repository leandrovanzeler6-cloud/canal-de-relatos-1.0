export const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const REGEX_PROTO = /^[A-HJ-NP-Z2-9]{12}$/;
export const MSG_INICIAL = "Seu relato foi recebido e ainda não foi analisado.";
export const CATEGORIAS = { assedio_moral: "Assédio moral", assedio_sexual: "Assédio sexual", discriminacao: "Discriminação", outra: "Outra situação" };
export const SITUACOES = { recebido: "Recebido", em_analise: "Em análise", concluido: "Concluído" };
export const CLASSIF = { nao_classificado: "Não classificado", baixa: "Prioridade baixa", media: "Prioridade média", alta: "Prioridade alta" };
export const MSG_PADRAO = {
  recebido: MSG_INICIAL,
  em_analise: "Seu relato está em análise pela equipe.",
  concluido: "A análise do seu relato foi concluída."
};

// 256 é múltiplo de 32: o módulo não introduz viés.
export function gerarProtocolo() {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return Array.from(b, x => ALFABETO[x % 32]).join("");
}
export const fmtProtocolo = p => p.match(/.{1,4}/g).join("-");
export const normProtocolo = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, "");
export function fmtData(ts) {
  return ts && ts.toDate ? ts.toDate().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
}
export function fmtDia(s) { return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split("-").reverse().join("/") : (s || "—"); }

// Cria elementos SEM innerHTML: tudo que é texto vira nó de texto.
export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    e.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return e;
}
export const selo = s => h("span", { class: "selo selo-" + s }, SITUACOES[s] || "—");

// Ícones: strings fixas do próprio código (nunca dados do usuário).
const ICONES = {
  escudo: '<path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  fone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  voltar: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
  inicio: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
  relatar: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  baixar: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
  entenda: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M8 7h7"/>',
  apoio: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/>'
};
export function icone(nome) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", class: "ico" })) s.setAttribute(k, v);
  s.innerHTML = ICONES[nome] || "";
  return s;
}
