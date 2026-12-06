import { h, icone, selo, CATEGORIAS, SITUACOES, CLASSIF, MSG_PADRAO, fmtData, fmtDia, fmtProtocolo, normProtocolo } from "./util.js";
import { db, auth, fs, au } from "./firebase.js";

let raiz = null, unsub = null, timer = null, lista = [], vigia = null, aviso = "", gaveta = null, voltarFoco = null, aoEsc = null;
const filtro = { sit: "", cat: "", cls: "", q: "" };
const ref = {};
const EVT = ["click", "keydown", "mousemove", "touchstart"];
const bump = () => { clearTimeout(timer); timer = setTimeout(() => { aviso = "Sessão encerrada por inatividade."; sairAdmin(false); }, 15 * 60 * 1000); };
const SEM_PERM = "Esta conta não tem permissão de administradora.";

function pararSessao() { if (vigia) { vigia(); vigia = null; } clearTimeout(timer); EVT.forEach(e => document.removeEventListener(e, bump)); fechar(); }

export function abrirAdmin(el) {
  raiz = el;
  if (unsub) unsub();
  telaLogin("");
  unsub = au.onAuthStateChanged(auth, async u => {
    if (!raiz) return;
    if (!u) { pararSessao(); const a = aviso; aviso = ""; telaLogin(a); return; }
    try {
      const s = await fs.getDoc(fs.doc(db, "admins", u.uid));
      if (!s.exists()) throw new Error("sem admin");
    } catch { aviso = SEM_PERM; await au.signOut(auth); return; }
    if (!raiz) return;
    EVT.forEach(e => document.addEventListener(e, bump)); bump();
    painel(u);
  });
}
export async function sairAdmin(deixandoRota) {
  pararSessao();
  if (deixandoRota) { if (unsub) unsub(); unsub = null; raiz = null; }
  try { await au.signOut(auth); } catch { /* ignora */ }
}

function telaLogin(msg) {
  const em = h("input", { id: "em", type: "email", autocomplete: "username", required: true });
  const sn = h("input", { id: "sn", type: "password", autocomplete: "current-password", required: true });
  const err = h("p", { class: "erro", role: "alert" }, msg || "");
  const btn = h("button", { class: "btn btn-primario btn-bloco", type: "submit" }, "Entrar");
  const form = h("form", { class: "cartao", onsubmit: async e => {
    e.preventDefault(); err.textContent = ""; btn.disabled = true;
    try { await au.signInWithEmailAndPassword(auth, em.value.trim(), sn.value); }
    catch { err.textContent = "E-mail ou senha incorretos."; btn.disabled = false; }
  } }, h("div", { class: "campo" }, h("label", { for: "em" }, "E-mail"), em), h("div", { class: "campo" }, h("label", { for: "sn" }, "Senha"), sn), err, btn);
  raiz.replaceChildren(h("div", { class: "login" }, h("span", { class: "logo grande" }, icone("escudo")),
    h("h1", { id: "titulo", tabindex: "-1" }, "Área administrativa"), form,
    h("a", { class: "btn btn-sec", href: "#inicio" }, "Voltar ao site")));
  document.getElementById("titulo").focus();
}

function sel(id, rot, ops, chave) {
  return h("div", { class: "campo" }, h("label", { for: id }, rot),
    h("select", { id, onchange: e => { filtro[chave] = e.target.value; desenhar(); } }, h("option", { value: "" }, "Todas"),
      Object.entries(ops).map(([k, v]) => h("option", { value: k, selected: filtro[chave] === k }, v))));
}
function painel(u) {
  ref.totais = h("div", { class: "totais" });
  ref.corpo = h("tbody");
  ref.cards = h("div", { class: "cards-lista" });
  ref.relCorpo = h("div");
  ref.rel = h("details", { class: "cartao", id: "relatorio" }, h("summary", {}, "Relatório em números"), ref.relCorpo);
  ref.status = h("p", { class: "mudo", role: "status" });
  raiz.replaceChildren(h("div", { class: "adm" },
    h("aside", { class: "adm-menu" },
      h("div", { class: "adm-id" }, h("span", { class: "logo" }, icone("escudo")), h("strong", {}, "Painel da administradora"), h("span", { class: "email" }, u.email)),
      h("div", { class: "adm-acoes" },
        h("a", { class: "btn btn-claro", href: "#inicio" }, "Voltar ao site"),
        h("button", { class: "btn btn-contorno", type: "button", onclick: () => sairAdmin(false) }, "Sair"))),
    h("section", { class: "adm-main" }, h("h1", { id: "titulo", tabindex: "-1" }, "Relatos recebidos"), ref.status, ref.totais, ref.rel,
      h("div", { class: "filtros" },
        sel("f-sit", "Situação", SITUACOES, "sit"), sel("f-cat", "Categoria", CATEGORIAS, "cat"), sel("f-cls", "Classificação", CLASSIF, "cls"),
        h("div", { class: "campo largo" }, h("label", { for: "f-q" }, "Buscar protocolo"), h("input", { id: "f-q", type: "text", autocomplete: "off", oninput: e => { filtro.q = e.target.value; desenhar(); } })),
        h("button", { class: "btn btn-sec largo", type: "button", onclick: carregar }, "Atualizar")),
      h("div", { class: "tab-wrap" }, h("table", {},
        h("thead", {}, h("tr", {}, ["Protocolo", "Enviado em", "Categoria", "Situação", "Classificação", "Abrir"].map(t => h("th", { scope: "col" }, t)))), ref.corpo)), ref.cards)));
  document.getElementById("titulo").focus();
  carregar();
}
function carregar() {
  if (vigia) { vigia(); vigia = null; }
  ref.status.textContent = "Carregando…";
  vigia = fs.onSnapshot(fs.query(fs.collection(db, "relatos"), fs.orderBy("criadoEm", "desc"), fs.limit(100)), s => {
    lista = s.docs.map(d => ({ id: d.id, ...d.data() }));
    ref.status.textContent = lista.length ? "Atualiza sozinho quando chegam novos relatos." : "Nenhum relato recebido ainda.";
    desenhar();
  }, () => { ref.status.replaceChildren(h("span", { class: "erro", role: "alert" }, "Não foi possível carregar os relatos.")); });
}
function desenhar() {
  desenharRel();
  const n = s => lista.filter(r => r.situacao === s).length;
  ref.totais.replaceChildren(...[["Total", lista.length], ["Recebidos", n("recebido")], ["Em análise", n("em_analise")], ["Concluídos", n("concluido")]].map(([t, v]) => h("div", { class: "total" }, h("b", {}, v), t)));
  const q = normProtocolo(filtro.q);
  const v = lista.filter(r => (!filtro.sit || r.situacao === filtro.sit) && (!filtro.cat || r.categoria === filtro.cat) && (!filtro.cls || r.classificacao === filtro.cls) && (!q || r.id.includes(q)));
  ref.cards.replaceChildren(...v.map(r => {
    const b = h("button", { class: "btn btn-primario btn-bloco", type: "button", "aria-label": "Abrir relato " + fmtProtocolo(r.id), onclick: () => abrir(r, b) }, "Abrir relato");
    return h("article", { class: "item-card" },
      h("div", { class: "item-topo" }, h("strong", { class: "proto" }, fmtProtocolo(r.id)), selo(r.situacao)),
      h("p", { class: "mudo" }, (CATEGORIAS[r.categoria] || "—") + " · " + fmtData(r.criadoEm)),
      h("p", { class: "mudo" }, "Classificação: " + (CLASSIF[r.classificacao] || "—")), b);
  }));
  ref.corpo.replaceChildren(...v.map(r => {
    const b = h("button", { class: "btn btn-sec", type: "button", "aria-label": "Abrir relato " + fmtProtocolo(r.id), onclick: () => abrir(r, b) }, "Abrir");
    return h("tr", {}, h("td", {}, fmtProtocolo(r.id)), h("td", {}, fmtData(r.criadoEm)), h("td", {}, CATEGORIAS[r.categoria] || "—"), h("td", {}, selo(r.situacao)), h("td", {}, CLASSIF[r.classificacao] || "—"), h("td", {}, b));
  }));
}

function fechar() {
  if (aoEsc) { document.removeEventListener("keydown", aoEsc); aoEsc = null; }
  if (gaveta) { gaveta.forEach(x => x.remove()); gaveta = null; if (voltarFoco && voltarFoco.isConnected) voltarFoco.focus(); }
}
function abrir(r, btnOrigem) {
  fechar(); voltarFoco = btnOrigem;
  const c = r.contato || {};
  const dado = (k, v) => [h("dt", {}, k), h("dd", {}, v || "—")];
  const sit = h("select", { id: "g-sit" }, Object.entries(SITUACOES).map(([k, v]) => h("option", { value: k, selected: k === r.situacao }, v)));
  const cls = h("select", { id: "g-cls" }, Object.entries(CLASSIF).map(([k, v]) => h("option", { value: k, selected: k === r.classificacao }, v)));
  const msg = h("textarea", { id: "g-msg", maxlength: "500" });
  const st = h("p", { role: "status", class: "ok-msg" });
  const err = h("p", { role: "alert", class: "erro" });
  const hist = h("ul", { class: "hist" });
  const salvar = h("button", { class: "btn btn-primario", type: "button", onclick: () => salvarAtualizacao(r, sit, cls, msg, salvar, st, err, hist) }, "Salvar atualização");
  const x = h("button", { class: "btn btn-sec", type: "button", "aria-label": "Fechar", onclick: fechar }, icone("fechar"));
  const ov = h("div", { class: "overlay", onclick: fechar });
  const g = h("aside", { class: "gaveta", role: "dialog", "aria-modal": "true", "aria-labelledby": "g-t" },
    h("header", {}, h("h2", { id: "g-t" }, "Relato " + fmtProtocolo(r.id)), x),
    h("dl", { class: "dados" }, dado("Protocolo", fmtProtocolo(r.id)), dado("Enviado em", fmtData(r.criadoEm)), dado("Categoria", CATEGORIAS[r.categoria]),
      dado("Tipo", r.tipoEnvio === "identificado" ? "Identificado" : "Anônimo"), dado("Data aproximada", fmtDia(r.dataAproximada)), dado("Local", r.local),
      dado("Contato", [c.nome, c.telefone, c.email].filter(Boolean).join(" · "))),
    h("h3", {}, "Descrição"), h("pre", { class: "texto" }, r.descricao),
    h("div", { class: "campo" }, h("label", { for: "g-sit" }, "Situação"), sit),
    h("div", { class: "campo" }, h("label", { for: "g-cls" }, "Classificação"), cls),
    h("div", { class: "campo" }, h("label", { for: "g-msg" }, "Mensagem visível à relatora (máx. 500; se vazia, usa a mensagem padrão da situação)"), msg),
    err, st,
    h("div", { class: "linha-btns" }, salvar, h("button", { class: "btn btn-perigo", type: "button", onclick: () => excluir(r) }, "Excluir")),
    h("h3", { style: "margin-top:20px" }, "Histórico"), hist);
  gaveta = [ov, g];
  raiz.append(ov, g);
  aoEsc = e => { if (e.key === "Escape") fechar(); };
  document.addEventListener("keydown", aoEsc);
  x.focus();
  carregarHist(r, hist);
}
async function carregarHist(r, ul) {
  try {
    const s = await fs.getDocs(fs.query(fs.collection(db, "relatos", r.id, "atualizacoes"), fs.orderBy("criadoEm", "desc")));
    ul.replaceChildren(...(s.empty ? [h("li", {}, "Nenhuma atualização registrada.")] : s.docs.map(d => { const a = d.data();
      return h("li", {}, h("strong", {}, fmtData(a.criadoEm)), " · ", SITUACOES[a.situacao], " · ", CLASSIF[a.classificacao], h("br"), "Por: " + a.adminEmail, h("br"), a.mensagem); })));
  } catch { ul.replaceChildren(h("li", {}, "Não foi possível carregar o histórico.")); }
}
async function salvarAtualizacao(r, sit, cls, msg, btn, st, err, hist) {
  err.textContent = ""; st.textContent = "";
  const m = msg.value.trim().slice(0, 500) || MSG_PADRAO[sit.value];
  btn.disabled = true;
  try {
    const u = auth.currentUser, t = fs.serverTimestamp(), b = fs.writeBatch(db);
    b.update(fs.doc(db, "relatos", r.id), { situacao: sit.value, classificacao: cls.value, atualizadoEm: t });
    b.update(fs.doc(db, "consulta_publica", r.id), { situacao: sit.value, mensagem: m, atualizadoEm: t });
    b.set(fs.doc(fs.collection(db, "relatos", r.id, "atualizacoes")), { situacao: sit.value, classificacao: cls.value, mensagem: m, adminUid: u.uid, adminEmail: u.email, criadoEm: t });
    await b.commit();
    r.situacao = sit.value; r.classificacao = cls.value; msg.value = "";
    st.textContent = "Atualização salva."; desenhar(); carregarHist(r, hist);
  } catch { err.textContent = "Não foi possível salvar a atualização."; }
  btn.disabled = false;
}
async function excluir(r) {
  if (!confirm("Excluir este relato, o registro público e o histórico? Esta ação não pode ser desfeita.")) return;
  try {
    const s = await fs.getDocs(fs.collection(db, "relatos", r.id, "atualizacoes"));
    const b = fs.writeBatch(db);
    s.docs.forEach(d => b.delete(d.ref));
    b.delete(fs.doc(db, "consulta_publica", r.id));
    b.delete(fs.doc(db, "relatos", r.id));
    await b.commit();
    lista = lista.filter(x => x.id !== r.id); fechar(); desenhar();
  } catch { alert("Não foi possível excluir o relato."); }
}

/* ---------- relatório em números (sem nenhum texto de relato) ---------- */
const TIPOS = { anonimo: "Anônimo", identificado: "Identificado" };
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function contar(fn) { const o = {}; lista.forEach(r => { const k = fn(r); if (k) o[k] = (o[k] || 0) + 1; }); return o; }
function secoes() {
  const porMes = contar(r => r.criadoEm && r.criadoEm.toDate ? (d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"))(r.criadoEm.toDate()) : "");
  const meses = {};
  Object.keys(porMes).sort().slice(-6).forEach(k => { const [a, m] = k.split("-"); meses[k] = MES[Number(m) - 1] + "/" + a; });
  return [
    { titulo: "Por categoria", rot: CATEGORIAS, dados: contar(r => r.categoria) },
    { titulo: "Por situação", rot: SITUACOES, dados: contar(r => r.situacao) },
    { titulo: "Por classificação", rot: CLASSIF, dados: contar(r => r.classificacao) },
    { titulo: "Por tipo de envio", rot: TIPOS, dados: contar(r => r.tipoEnvio) },
    { titulo: "Por mês", rot: meses, dados: porMes }
  ];
}
function barras(s) {
  const max = Math.max(1, ...Object.values(s.dados));
  return h("div", {}, h("h3", {}, s.titulo), h("div", { class: "barras" }, Object.entries(s.rot).map(([k, v]) => {
    const n = s.dados[k] || 0;
    return [h("span", {}, v), h("div", { class: "barra" }, h("span", { style: "width:" + Math.round(n / max * 100) + "%" })), h("strong", {}, n)];
  })));
}
function baixarCsv() {
  const linhas = [["secao", "item", "quantidade"], ["Geral", "Total de relatos", lista.length]];
  secoes().forEach(s => Object.entries(s.rot).forEach(([k, v]) => linhas.push([s.titulo, v, s.dados[k] || 0])));
  const blob = new Blob(["\ufeff" + linhas.map(l => l.join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "relatorio-canal-de-relatos.csv";
  document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
}
function salvarPdf() {
  ref.rel.open = true;
  document.body.classList.add("imprimindo");
  const fim = () => { document.body.classList.remove("imprimindo"); window.removeEventListener("afterprint", fim); };
  window.addEventListener("afterprint", fim);
  window.print();
}
function desenharRel() {
  if (!ref.relCorpo) return;
  ref.relCorpo.replaceChildren(
    h("h2", {}, "Canal de Relatos: relatório em números"),
    h("p", { class: "mudo" }, `Só números, sem nenhum texto de relato. Base: ${lista.length} relato(s) carregado(s) (até os 100 mais recentes). Gerado em ${new Date().toLocaleDateString("pt-BR")}.`),
    h("div", { class: "linha-btns nao-imprimir" },
      h("button", { class: "btn btn-sec", type: "button", onclick: baixarCsv }, "Baixar CSV"),
      h("button", { class: "btn btn-primario", type: "button", onclick: salvarPdf }, "Salvar como PDF")),
    h("div", { class: "rel-grid" }, secoes().map(barras)));
}
