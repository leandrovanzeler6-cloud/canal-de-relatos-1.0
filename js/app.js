import { h, icone, selo, CATEGORIAS, SITUACOES, MSG_INICIAL, REGEX_PROTO, gerarProtocolo, fmtProtocolo, normProtocolo, fmtData } from "./util.js";
import { ok, db, fs } from "./firebase.js";
import { LOCAIS } from "./locais.js";

const main = document.getElementById("conteudo");
let adminMod = null, rotaAtual = "";
const vazio = () => ({ tipo: "anonimo", categoria: "", descricao: "", data: "", local: "", nome: "", tel: "", email: "", hp: "" });
let vigia = null, convite = null;
const pararVigia = () => { if (vigia) { vigia(); vigia = null; } };
const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); convite = e; if (rotaAtual === "inicio") rotear(); });
window.addEventListener("appinstalled", () => { convite = null; if (rotaAtual === "inicio") rotear(); });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
let rasc = vazio(), passo = 1, protoPre = "", falhas = 0, bloqueioAte = 0;
const GUIAS = ["O que aconteceu?", "Quando aconteceu?", "Onde aconteceu?"];
const GUIA_GOV = "https://www.gov.br/hubrasil/pt-br/acesso-a-informacao/agentes-publicos/legislacao-e-normas-de-gestao-de-pessoas/assedio/guia-de-prevencao-e-enfrentamento-a-todas-as-formas-de-assedio-e-discriminacao.pdf";
const MSG_NAO = "Não foi possível localizar um relato com este protocolo. Confira os caracteres digitados e tente novamente.";

document.querySelectorAll("[data-ico]").forEach(e => e.prepend(icone(e.dataset.ico)));
document.getElementById("pular").addEventListener("click", e => { e.preventDefault(); main.focus(); });

function mostrar(no) {
  main.replaceChildren();
  if (!ok) main.append(h("div", { class: "aviso", role: "alert" }, "O Firebase ainda não foi configurado. Edite o arquivo js/firebase-config.js com os dados do seu projeto."));
  main.append(no);
  const t = document.getElementById("titulo");
  if (t) t.focus();
  window.scrollTo(0, 0);
}
const titulo = txt => h("h1", { id: "titulo", tabindex: "-1" }, txt);
const avisoProto = () => h("p", { class: "proto-aviso" }, "Protótipo acadêmico: use apenas dados fictícios.");
const tel = (n, rot, cls = "btn btn-perigo") => h("a", { class: cls, href: "tel:" + n }, icone("fone"), rot);

/* ---------- INÍCIO ---------- */
const passoItem = (n, t, d) => h("li", {}, h("span", { class: "num" }, n), h("div", {}, h("strong", {}, t), h("span", {}, d)));
function telaInicio() {
  return h("div", { class: "tela" },
    h("section", { class: "hero" },
      h("span", { class: "selo selo-claro" }, icone("cadeado"), "Envio anônimo e sem cadastro"),
      titulo("Você não está sozinha."),
      h("p", {}, "Um espaço para registrar e acompanhar relatos de assédio e discriminação, no seu tempo e do seu jeito."),
      h("div", { class: "acoes" },
        h("a", { class: "btn btn-primario", href: "#relato" }, "Fazer um relato"),
        h("a", { class: "btn btn-sec", href: "#acompanhar" }, "Acompanhar relato"))),
    avisoProto(),
    h("section", { class: "cartao" }, h("h2", {}, "Como funciona"),
      h("ol", { class: "passos" },
        passoItem(1, "Conte o que aconteceu", "Escolha a categoria e descreva a situação."),
        passoItem(2, "Receba seu protocolo", "Um código único para consultar depois."),
        passoItem(3, "Acompanhe o status", "Veja se o relato foi recebido, está em análise ou foi concluído."))),
    h("section", { class: "perigo" }, h("h2", {}, "Em perigo agora?"),
      h("p", {}, "Se você está em risco ou viu uma agressão acontecendo, ligue para a polícia."),
      tel("190", "Ligar 190", "btn btn-perigo btn-bloco"),
      h("div", { class: "atalhos" }, tel("180", "Ligue 180", "btn"), tel("100", "Disque 100", "btn"))),
    cartaoInstalar(),
    h("details", { class: "cartao" }, h("summary", {}, "Privacidade e limites do canal"),
      h("p", {}, "Não pedimos mais do que o necessário: não há cadastro e não usamos rastreadores."),
      h("p", {}, "O canal não investiga, não aplica sanções, não encaminha casos a autoridades e não é um serviço de emergência."),
      h("p", {}, "Por ser um protótipo, os relatos de teste são apagados ao fim da demonstração. Em uso real, o prazo de guarda e o procedimento de exclusão seriam definidos e informados antes.")));
}

function cartaoInstalar() {
  if (instalado()) return null;
  const corpo = convite
    ? h("button", { class: "btn btn-primario btn-bloco", type: "button", onclick: async () => { convite.prompt(); try { await convite.userChoice; } catch { /* ignora */ } convite = null; rotear(); } }, icone("baixar"), "Instalar app")
    : h("p", { class: "nota" }, ehIOS()
        ? "No iPhone, abra este site no Safari, toque em Compartilhar (ou nos três pontinhos) e escolha “Adicionar à Tela de Início”."
        : "No Android, toque nos três pontinhos do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”.");
  return h("section", { class: "cartao" }, h("h2", {}, "Tenha o app no celular"),
    h("p", { class: "mudo" }, "Instale o Canal de Relatos e abra com um toque, direto da tela inicial."), corpo);
}

/* ---------- ENTENDA ---------- */
const bloco = (t, d) => h("section", { class: "cartao" }, h("h2", {}, t), h("p", { class: "mudo" }, d));
function telaEntenda() {
  return h("div", { class: "tela" }, titulo("O que é assédio?"),
    h("p", { class: "mudo" }, "Você não precisa saber o nome do que viveu para fazer um relato. Se algo te deixou desconfortável, vale registrar."),
    bloco("Assédio moral", "Humilhações, ameaças, isolamento ou cobranças abusivas que se repetem e ferem a dignidade da pessoa, no trabalho ou nos estudos."),
    h("section", { class: "cartao" }, h("h2", {}, "Assédio sexual"),
      h("p", { class: "mudo" }, "Piadas ou insinuações de conteúdo sexual, pedidos de favores sexuais, contato físico ou gestos sem consentimento."),
      h("p", { class: "mudo" }, "No Código Penal (art. 216-A), assédio sexual é constranger alguém para obter vantagem ou favorecimento sexual, aproveitando-se da condição de superior hierárquico ou de ascendência no emprego, cargo ou função. Muitas situações não se encaixam nessa definição e, mesmo assim, podem ser relatadas e merecem atenção.")),
    bloco("Discriminação", "Tratamento desigual ou ofensivo por causa de gênero, raça, orientação sexual, deficiência ou outra característica da pessoa."),
    h("p", { class: "nota" }, "Informação geral, que não substitui orientação jurídica. Em caso de dúvida, procure um dos canais de apoio."),
    h("a", { class: "btn btn-sec btn-bloco", href: GUIA_GOV, target: "_blank", rel: "noopener noreferrer" }, "Guia do governo federal sobre assédio e discriminação"));
}

/* ---------- APOIO ---------- */
const canal = (nome, desc, num, urg) => h("section", { class: "cartao canal" + (urg ? " urgente" : "") },
  h("div", {}, h("h2", {}, nome), h("p", {}, desc)), tel(num, "Ligar " + num, urg ? "btn btn-perigo" : "btn btn-primario"));
function telaApoio() {
  return h("div", { class: "tela" }, titulo("Canais de apoio"),
    h("p", { class: "mudo" }, "Serviços públicos gratuitos, disponíveis para você."),
    canal("Ligue 180", "Central de Atendimento à Mulher.", "180"),
    canal("Disque 100", "Denúncias de violações de direitos humanos, incluindo discriminação.", "100"),
    canal("190", "Polícia: emergência.", "190", true),
    h("h2", { class: "sec" }, "Perto de você, em Cametá"),
    LOCAIS.map(l => h("section", { class: "cartao canal" },
      h("div", {}, h("h2", {}, l.nome), h("p", {}, l.descricao), l.endereco ? h("p", {}, l.endereco) : null),
      l.tel ? tel(l.tel.replace(/\D/g, ""), "Ligar", "btn btn-primario") : null)),
    h("p", { class: "nota" }, "Este canal não substitui o atendimento de emergência. Em risco imediato, ligue 190."));
}

/* ---------- RELATO ---------- */
const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const progresso = () => h("div", {},
  h("p", { class: "mudo" }, `Passo ${passo} de 2`),
  h("div", { class: "prog", role: "progressbar", "aria-valuemin": "1", "aria-valuemax": "2", "aria-valuenow": passo, "aria-label": `Passo ${passo} de 2` }, h("span", { style: `width:${passo * 50}%` })));
const redesenhar = () => mostrar(telaRelato());

function opcaoTipo(v, t, d) {
  const id = "tipo-" + v;
  return h("label", { class: "opcao", for: id },
    h("input", { type: "radio", name: "tipo", id, value: v, checked: rasc.tipo === v, onchange: () => { rasc.tipo = v; } }),
    h("span", {}, h("strong", {}, t), h("small", {}, d)));
}
function passo1() {
  return h("div", {}, titulo("Fazer um relato"), avisoProto(),
    h("fieldset", {}, h("legend", { class: "mudo" }, "Como você prefere enviar?"),
      opcaoTipo("anonimo", "Anônimo", "Não pedimos nome nem contato."),
      opcaoTipo("identificado", "Identificado", "Você pode informar nome, telefone ou e-mail.")),
    h("p", { class: "nota" }, "Limites do anonimato: provedores de internet podem registrar dados técnicos de conexão, e o próprio texto do relato pode permitir que você seja reconhecida."),
    h("button", { class: "btn btn-primario btn-bloco", type: "button", onclick: () => { passo = 2; redesenhar(); } }, "Continuar"));
}
function campo(id, rotulo, input) { return h("div", { class: "campo" }, h("label", { for: id }, rotulo), input); }
function passo2() {
  const ident = rasc.tipo === "identificado";
  const cont = h("span", { class: "contador", "aria-live": "off" }, `${rasc.descricao.length} / 5000`);
  const desc = h("textarea", { id: "desc", maxlength: "5000", required: true, value: rasc.descricao, oninput: e => { rasc.descricao = e.target.value; cont.textContent = `${e.target.value.length} / 5000`; } });
  const cats = h("fieldset", {}, h("legend", {}, "Categoria (obrigatória)"),
    h("div", { class: "chips" }, Object.entries(CATEGORIAS).map(([k, v]) =>
      h("label", { class: "chip" }, h("input", { type: "radio", name: "cat", value: k, checked: rasc.categoria === k, onchange: () => { rasc.categoria = k; } }), h("span", {}, v)))));
  const guia = h("div", { class: "guia" }, h("p", {}, "Quer ajuda para começar? Toque para adicionar uma pergunta ao texto:"),
    h("div", { class: "chips-guia" }, GUIAS.map(g => h("button", { type: "button", class: "chip-guia", onclick: () => {
      if (!desc.value.includes(g)) { desc.value = (desc.value.trim() ? desc.value.replace(/\s*$/, "\n\n") : "") + g + "\n"; rasc.descricao = desc.value; cont.textContent = `${desc.value.length} / 5000`; }
      desc.focus(); desc.setSelectionRange(desc.value.length, desc.value.length);
    } }, g))));
  const inp = (id, key, type, max) => h("input", { id, type, maxlength: max, value: rasc[key], oninput: e => { rasc[key] = e.target.value; } });
  const erro = h("p", { class: "erro", role: "alert", id: "erro" });
  const btn = h("button", { class: "btn btn-primario", type: "button", onclick: () => enviar(btn) }, "Enviar relato");
  return h("div", {}, titulo("Conte o que aconteceu"), avisoProto(),
    h("button", { class: "voltar", type: "button", onclick: () => { passo = 1; redesenhar(); } }, icone("voltar"), "Voltar"),
    cats,
    h("div", { class: "campo" }, h("label", { for: "desc" }, "Descrição (obrigatória, mínimo 10 caracteres)"), guia, desc, cont),
    campo("data", "Data aproximada (opcional)", h("input", { id: "data", type: "date", max: hoje(), value: rasc.data, onchange: e => { rasc.data = e.target.value; } })),
    campo("local", "Local (opcional)", inp("local", "local", "text", 200)),
    ident ? h("fieldset", {}, h("legend", {}, "Contato (opcional)"),
      campo("nome", "Nome", inp("nome", "nome", "text", 120)),
      campo("tel", "Telefone", inp("tel", "tel", "tel", 40)),
      campo("email", "E-mail", inp("email", "email", "email", 160))) : null,
    h("div", { class: "hp", "aria-hidden": "true" }, h("label", { for: "site" }, "Não preencha"), h("input", { id: "site", name: "site", type: "text", tabindex: "-1", autocomplete: "off", oninput: e => { rasc.hp = e.target.value; } })),
    erro, btn);
}
function telaRelato() { return h("section", { class: "cartao" }, progresso(), passo === 1 ? passo1() : passo2()); }

async function enviar(btn) {
  const err = document.getElementById("erro");
  err.textContent = "";
  const desc = rasc.descricao.trim();
  if (!rasc.categoria) { err.textContent = "Escolha uma categoria."; return; }
  if (GUIAS.reduce((t, g) => t.split(g).join(""), desc).trim().length < 10) { err.textContent = "Descreva a situação com pelo menos 10 caracteres."; document.getElementById("desc").focus(); return; }
  if (desc.length > 5000) { err.textContent = "A descrição pode ter no máximo 5000 caracteres."; return; }
  if (rasc.data && rasc.data > hoje()) { err.textContent = "A data não pode estar no futuro."; document.getElementById("data").focus(); return; }
  if (rasc.hp) { concluir(gerarProtocolo()); return; } // isca preenchida: finge sucesso, não grava
  let ultimo = 0;
  try { ultimo = Number(localStorage.getItem("ultimoEnvio") || 0); } catch { /* ignora */ }
  const espera = 30000 - (Date.now() - ultimo);
  if (espera > 0) { err.textContent = `Aguarde ${Math.ceil(espera / 1000)} segundos para enviar outro relato.`; return; }
  if (!ok) { err.textContent = "O Firebase não está configurado."; return; }
  btn.disabled = true; btn.textContent = "Enviando…";
  const p = gerarProtocolo();
  const d = { protocolo: p, tipoEnvio: rasc.tipo, categoria: rasc.categoria, descricao: desc, situacao: "recebido", classificacao: "nao_classificado", criadoEm: fs.serverTimestamp() };
  if (rasc.data) d.dataAproximada = rasc.data;
  if (rasc.local.trim()) d.local = rasc.local.trim();
  if (rasc.tipo === "identificado") {
    const c = {};
    if (rasc.nome.trim()) c.nome = rasc.nome.trim();
    if (rasc.tel.trim()) c.telefone = rasc.tel.trim();
    if (rasc.email.trim()) c.email = rasc.email.trim();
    if (Object.keys(c).length) d.contato = c;
  }
  try {
    if (!navigator.onLine) throw new Error("offline");
    const b = fs.writeBatch(db);
    b.set(fs.doc(db, "relatos", p), d);
    b.set(fs.doc(db, "consulta_publica", p), { protocolo: p, situacao: "recebido", mensagem: MSG_INICIAL, atualizadoEm: fs.serverTimestamp() });
    await Promise.race([b.commit(), new Promise((_, rej) => setTimeout(() => rej(new Error("tempo")), 15000))]);
    try { localStorage.setItem("ultimoEnvio", String(Date.now())); } catch { /* ignora */ }
    concluir(p);
  } catch {
    btn.disabled = false; btn.textContent = "Enviar relato";
    err.textContent = "Não foi possível enviar o relato. Nenhum protocolo foi gerado. Verifique sua conexão e tente novamente.";
  }
}
function concluir(p) { rasc = vazio(); passo = 1; mostrar(telaSucesso(p)); }
function telaSucesso(p) {
  const msg = h("p", { class: "ok-msg", role: "status" });
  return h("section", { class: "cartao centro" },
    h("div", { class: "ok-ico" }, icone("check")),
    titulo("Relato enviado!"),
    h("p", {}, "Seu protocolo:"),
    h("div", { class: "protocolo" }, fmtProtocolo(p)),
    h("button", { class: "btn btn-sec", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(fmtProtocolo(p)); msg.textContent = "Protocolo copiado!"; } catch { msg.textContent = "Não foi possível copiar. Selecione e copie manualmente."; } } }, icone("copiar"), "Copiar protocolo"),
    msg,
    h("p", { class: "nota" }, "Anote em um lugar seguro; o protocolo não pode ser recuperado."),
    h("div", { class: "linha-btns" },
      h("a", { class: "btn btn-primario", href: "#acompanhar", onclick: () => { protoPre = fmtProtocolo(p); } }, "Acompanhar agora"),
      h("a", { class: "btn btn-sec", href: "#inicio" }, "Voltar ao início")));
}

/* ---------- ACOMPANHAR ---------- */
function telaAcompanhar() {
  const t = h("div", { class: "tela" });
  const formulario = () => {
    const inp = h("input", { id: "proto", type: "text", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "XXXX-XXXX-XXXX", value: protoPre });
    protoPre = "";
    const err = h("p", { class: "erro", role: "alert" });
    const btn = h("button", { class: "btn btn-primario btn-bloco", type: "submit" }, "Acessar");
    t.replaceChildren(titulo("Acompanhar relato"),
      h("form", { class: "cartao", onsubmit: e => { e.preventDefault(); consultar(inp.value, err, btn); } },
        h("div", { class: "campo" }, h("label", { for: "proto" }, "Protocolo"), inp, h("small", { class: "mudo" }, "Pode digitar com ou sem hífens.")), err, btn));
  };
  async function consultar(v, err, btn) {
    err.textContent = "";
    if (Date.now() < bloqueioAte) { err.textContent = `Muitas tentativas. Aguarde ${Math.ceil((bloqueioAte - Date.now()) / 1000)} segundos.`; return; }
    if (!ok) { err.textContent = "O Firebase não está configurado."; return; }
    const p = normProtocolo(v);
    let dados = null;
    if (REGEX_PROTO.test(p)) {
      btn.disabled = true;
      try { const s = await fs.getDoc(fs.doc(db, "consulta_publica", p)); if (s.exists()) dados = s.data(); }
      catch { btn.disabled = false; err.textContent = "Não foi possível consultar agora. Verifique sua conexão e tente novamente."; return; }
      btn.disabled = false;
    }
    if (!dados) { if (++falhas >= 5) { bloqueioAte = Date.now() + 60000; falhas = 0; } err.textContent = MSG_NAO; return; }
    falhas = 0;
    const volta = () => { pararVigia(); formulario(); };
    const chave = d => d.situacao + "|" + d.mensagem + "|" + (d.atualizadoEm && d.atualizadoEm.toMillis ? d.atualizadoEm.toMillis() : "");
    let ultima = chave(dados);
    t.replaceChildren(resultado(p, dados, volta));
    document.getElementById("titulo").focus();
    pararVigia();
    vigia = fs.onSnapshot(fs.doc(db, "consulta_publica", p), s => {
      if (!s.exists()) return;
      const d = s.data(), k = chave(d);
      if (k === ultima) return;
      ultima = k;
      t.replaceChildren(resultado(p, d, volta));
    }, () => { /* sem conexão: mantém o que já está na tela */ });
  }
  formulario();
  return t;
}
function resultado(p, d, nova) {
  const ordem = ["recebido", "em_analise", "concluido"];
  const atual = Math.max(0, ordem.indexOf(d.situacao));
  return h("div", {}, titulo("Situação do relato"),
    h("section", { class: "cartao" },
      h("p", { class: "mudo" }, "Protocolo"), h("div", { class: "protocolo" }, fmtProtocolo(p)), selo(ordem[atual]),
      h("ol", { class: "linha" }, ordem.map((s, i) =>
        h("li", { class: i < atual ? "feito" : i === atual ? "atual" : "futuro", "aria-current": i === atual ? "step" : null },
          h("span", { class: "marco" }, i < atual ? icone("check") : i === atual ? "●" : ""),
          h("div", {}, h("strong", {}, SITUACOES[s]),
            i < atual ? h("small", {}, "Etapa concluída") : null,
            i === atual ? [h("small", {}, "Atualizado em " + fmtData(d.atualizadoEm)), h("div", { class: "msg-eq" }, h("strong", {}, "Mensagem da equipe"), h("p", {}, d.mensagem))] : null))))),
    h("p", { class: "mudo", role: "status" }, "Esta tela se atualiza sozinha: não precisa recarregar a página."),
    h("p", { class: "nota" }, "O conteúdo do seu relato não é exibido aqui. “Concluído” não indica veracidade nem o resultado do caso."),
    h("button", { class: "btn btn-sec btn-bloco", type: "button", onclick: () => { nova(); document.getElementById("titulo").focus(); } }, "Nova consulta"));
}

/* ---------- ROTAS ---------- */
const rotas = { inicio: telaInicio, relato: () => telaRelato(), acompanhar: telaAcompanhar, entenda: telaEntenda, apoio: telaApoio };
async function rotear() {
  const r = location.hash.replace("#", "") || "inicio";
  pararVigia();
  if (rotaAtual === "admin" && r !== "admin" && adminMod) adminMod.sairAdmin(true);
  rotaAtual = r;
  document.body.classList.toggle("admin", r === "admin");
  document.querySelectorAll("[data-rota]").forEach(a => a.dataset.rota === r ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (r === "admin") {
    main.replaceChildren();
    if (!ok) { main.append(h("div", { class: "aviso", role: "alert" }, "O Firebase ainda não foi configurado. Edite js/firebase-config.js.")); return; }
    adminMod = await import("./admin.js");
    adminMod.abrirAdmin(main);
    return;
  }
  mostrar((rotas[r] || telaInicio)());
}
window.addEventListener("hashchange", rotear);
rotear();

// Tela de abertura: fica pelo menos ~1,4 s e some suavemente.
const splash = document.getElementById("splash");
if (splash) {
  setTimeout(() => { splash.classList.add("saindo"); setTimeout(() => splash.remove(), 450); }, Math.max(0, 1400 - performance.now()));
}
