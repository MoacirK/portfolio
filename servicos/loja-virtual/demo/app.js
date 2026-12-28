// Demonstração da loja virtual. As peças ficam em dados.js e nada é enviado nem vendido.
let LOJA, CAMPANHA, DEPOIMENTOS, PECAS;
const $ = (id) => document.getElementById(id);
const CHAVE = "demo-loja-sacola";

const dinheiro = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const temPreco = (p) => typeof p.preco === "number";
// Promoção: o preço promocional precisa ser menor que o preço normal
const temPromo = (p) => temPreco(p) && typeof p.promocao === "number" && p.promocao < p.preco;
const valor = (p) => (temPromo(p) ? p.promocao : p.preco);
const desconto = (p) => Math.round((1 - p.promocao / p.preco) * 100);
const precoTexto = (p) => (temPreco(p) ? dinheiro(valor(p)) : "Consulte");
const precoHtml = (p) => (temPromo(p)
  ? `<s>${dinheiro(p.preco)}</s> <span class="promo">${dinheiro(p.promocao)}</span>`
  : precoTexto(p));
const PROMO = "Promoções";
const seloPromo = (p) => `<span class="selo-promo grande"><small>Promoção</small>-${desconto(p)}%</span>`;
// O texto vem do painel: nunca entra na página como HTML
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const caminho = (f) => esc(String(f || "").replace(/^\//, ""));
const buscar = (id) => PECAS.find((p) => p.id === id);
// No lugar de abrir o WhatsApp, mostra a mensagem que a loja receberia
function mostrarMensagem(texto) {
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  $("mensagem-texto").textContent = texto;
  $("mensagem").showModal();
}
// Rola só a loja: scrollIntoView também mexeria na página em volta dela
const irPara = (id) => {
  const el = $(id);
  const folga = id === "inicio" ? 200 : parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - folga });
};
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  irPara(a.getAttribute("href").slice(1));
});
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const semMovimento = () => false; // as animações ficam ligadas para todos
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Desenhos usados enquanto a peça não tem foto
const MOLDES = {
  curto: "M45 20l9 4q6 6 12 0l9-4 3 30-8 22 18 52q-28 9-56 0l18-52-8-22z",
  longo: "M45 20l9 4q6 6 12 0l9-4 3 30-8 22 20 80q-30 9-60 0l20-80-8-22z",
  macacao: "M44 22l10 2q6 8 12 0l10-2 3 34-7 18 8 78H66l-6-60-6 60H40l8-78-7-18z",
  conjunto: "M44 22l10 2q6 8 12 0l10-2 6 30-12 5-1 9H51l-1-9-12-5zM50 71h20l12 58q-22 7-44 0z",
  blusa: "M42 30l12-4q6 8 12 0l12 4 16 24-13 8-7-10 3 46H43l3-46-7 10-13-8z",
  calca: "M44 36h32l8 114H66l-6-82-6 82H36z",
};

// Enquadre escolhido no painel (posição e zoom); só números entram no estilo
function enquadre(e) {
  if (!e || typeof e !== "object") return "";
  const n = (v, a, b, p) => (Number.isFinite(Number(v)) ? Math.min(b, Math.max(a, Number(v))) : p);
  const x = n(e.x, 0, 100, 50), y = n(e.y, 0, 100, 22), z = n(e.zoom, 1, 3, 1);
  return ` style="object-position:${x}% ${y}%;transform-origin:${x}% ${y}%${z > 1 ? `;transform:scale(${z})` : ""}"`;
}

// Cartões, arara e sacola usam a versão pequena da foto (quando o painel criou uma)
function imagem(p, alt = "") {
  if (p.foto) return `<img src="${caminho(p.fotoMini || p.foto)}" alt="${esc(alt)}" loading="lazy" decoding="async"${enquadre(p.fotoEnquadre)}>`;
  return `<svg class="roupa" viewBox="0 0 120 160" aria-hidden="true"><path d="${MOLDES[p.modelo] || MOLDES.curto}" fill="${esc(p.cor || "#a3152d")}"/></svg>`;
}

// Coloca uma foto da loja num espaço da página; sem foto, o espaço some
function foto(id, arquivo, alt = "", enq = null) {
  $(id).hidden = !arquivo;
  $(id).innerHTML = arquivo ? `<img src="${caminho(arquivo)}" alt="${esc(alt)}" loading="lazy" decoding="async"${enquadre(enq)}>` : "";
}

/* ---------- Cores ---------- */

// Bolinha de cor para os nomes mais comuns; cor desconhecida fica só com o nome
const CORES = {
  "preto": "#1d1a18", "preta": "#1d1a18", "branco": "#fbfaf6", "branca": "#fbfaf6", "off white": "#f3eee2", "off-white": "#f3eee2",
  "nude": "#e3c3a8", "bege": "#d9c3a0", "areia": "#d8c7a7", "caramelo": "#b5763a", "marrom": "#6b4226", "chocolate": "#4a2c1d",
  "vermelho": "#b3122a", "vermelha": "#b3122a", "vinho": "#6d1a2b", "marsala": "#7b2a35", "bordo": "#6d1a2b",
  "rosa": "#e8a0b4", "rose": "#e9b8b0", "pink": "#e0457b", "fucsia": "#c2185b", "lilas": "#b9a0d4", "roxo": "#6a3d9a", "roxa": "#6a3d9a",
  "azul marinho": "#1f2a44", "marinho": "#1f2a44", "azul bebe": "#a9c8e8", "azul royal": "#2546a8", "azul": "#2f5fae", "jeans": "#4a6b94",
  "verde agua": "#8fd3c3", "verde militar": "#5b5e34", "verde oliva": "#6b6b35", "oliva": "#6b6b35", "verde": "#2f7d4a", "esmeralda": "#1f7a5a",
  "amarelo": "#f0c93a", "amarela": "#f0c93a", "mostarda": "#c9971c", "laranja": "#e57a2e", "terracota": "#b6553a", "coral": "#f07b6a",
  "dourado": "#c9a44a", "dourada": "#c9a44a", "prata": "#c0c0c8", "prateado": "#c0c0c8", "prateada": "#c0c0c8", "cinza": "#8a8a8a", "chumbo": "#4b4b4f",
};
const semAcento = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/-/g, " ").trim();
function corDe(nome) {
  const n = semAcento(nome);
  const chave = Object.keys(CORES).sort((a, b) => b.length - a.length).find((k) => n === k || n.startsWith(k + " "));
  return chave ? CORES[chave] : null;
}
const variacao = (tamanho, cor) => `Tamanho ${esc(tamanho)}${cor ? `, cor ${esc(cor)}` : ""}`;

/* ---------- Sacola (guardada só no aparelho da cliente) ---------- */

let sacola = [];

function lerSacola() {
  try {
    const salva = JSON.parse(localStorage.getItem(CHAVE)) || [];
    // Descarta o que saiu do catálogo ou esgotou desde a última visita
    return salva.filter((i) => buscar(i.id)?.tamanhos.includes(i.tamanho) && (!i.cor || buscar(i.id).cores.includes(i.cor)) && i.qtd > 0);
  } catch {
    return [];
  }
}

const quantidade = () => sacola.reduce((s, i) => s + i.qtd, 0);
const total = () => sacola.reduce((s, i) => s + (temPreco(buscar(i.id)) ? valor(buscar(i.id)) : 0) * i.qtd, 0);
const aConsultar = () => sacola.some((i) => !temPreco(buscar(i.id)));

function mensagemPedido() {
  const linhas = sacola.map((i) => {
    const p = buscar(i.id);
    return `• ${i.qtd}x ${p.nome} (tamanho ${i.tamanho}${i.cor ? `, cor ${i.cor}` : ""}): ${temPreco(p) ? dinheiro(valor(p) * i.qtd) : "a consultar"}`;
  });
  return `Oi! Vim do seu site da Point Beauty e quero:\n\n${linhas.join("\n\n")}\n\nTotal: ${dinheiro(total())}${aConsultar() ? " + itens a consultar" : ""}\n\nPodem confirmar se está disponível?`;
}

function desenharSacola() {
  try { localStorage.setItem(CHAVE, JSON.stringify(sacola)); } catch { /* navegação privada */ }
  const qtd = quantidade();
  $("contador").textContent = qtd;
  $("contador").hidden = qtd === 0;
  $("sacola-vazia").hidden = qtd > 0;
  $("fechamento").hidden = qtd === 0;
  $("itens").innerHTML = sacola.map((i, n) => {
    const p = buscar(i.id);
    return `
    <li>
      <span class="miniatura">${imagem(p)}</span>
      <div class="item-info">
        <strong>${esc(p.nome)}</strong>
        <span>${variacao(i.tamanho, i.cor)}, ${precoTexto(p)}</span>
        <button type="button" data-n="${n}" data-acao="remover">Remover</button>
      </div>
      <div class="quantidade">
        <button type="button" data-n="${n}" data-acao="menos" aria-label="Diminuir quantidade">−</button>
        <span>${i.qtd}</span>
        <button type="button" data-n="${n}" data-acao="mais" aria-label="Aumentar quantidade">+</button>
      </div>
    </li>`;
  }).join("");
  const valor = dinheiro(total()) + (aConsultar() ? " + a consultar" : "");
  $("total").textContent = valor;
  $("barra").hidden = qtd === 0;
  $("barra-qtd").textContent = `${plural(qtd, "peça", "peças")} na sacola`;
  $("barra-total").textContent = valor;
}

$("itens").addEventListener("click", (e) => {
  const botao = e.target.closest("[data-acao]");
  if (!botao) return;
  const item = sacola[botao.dataset.n];
  if (botao.dataset.acao === "mais") item.qtd++;
  if (botao.dataset.acao === "menos") item.qtd--;
  if (botao.dataset.acao === "remover") item.qtd = 0;
  sacola = sacola.filter((i) => i.qtd > 0);
  desenharSacola();
});

$("enviar").addEventListener("click", () => mostrarMensagem(mensagemPedido()));
$("novo-pedido").addEventListener("click", () => {
  sacola = [];
  desenharSacola();
  fechar($("mensagem"));
});
const abrirSacola = () => $("sacola").showModal();
$("abrir-sacola").addEventListener("click", abrirSacola);
$("barra-abrir").addEventListener("click", abrirSacola);
const voltarPecas = () => {
  fechar($("sacola"));
  irPara("pecas");
};
$("ir-pecas").addEventListener("click", voltarPecas);
$("mais-roupas").addEventListener("click", voltarPecas);

// Janelas fecham deslizando para baixo (ou somem) em vez de sumir de uma vez
function fechar(d) {
  if (!d.open || d.classList.contains("saindo")) return;
  if (semMovimento()) { // sem deslizar: só some, depressa
    d.classList.add("saindo");
    d.animate({ opacity: [1, 0] }, 150).finished.catch(() => {}).then(() => { d.classList.remove("saindo"); d.close(); });
    return;
  }
  d.classList.add("saindo");
  setTimeout(() => { d.classList.remove("saindo"); d.close(); }, 240);
}
document.querySelectorAll("dialog").forEach((d) => {
  // Tocar fora da janela fecha
  d.addEventListener("click", (e) => { if (e.target === d) fechar(d); });
  d.addEventListener("cancel", (e) => { e.preventDefault(); fechar(d); });
  d.querySelector(".fechar-form")?.addEventListener("submit", (e) => { e.preventDefault(); fechar(d); });
});

/* ---------- Detalhe da peça ---------- */

let aberta;

function abrirPeca(id) {
  aberta = buscar(id);
  const esgotada = aberta.tamanhos.length === 0;
  montarGaleria(aberta);
  $("peca-nome").textContent = aberta.nome;
  $("peca-preco").innerHTML = precoHtml(aberta) + (temPromo(aberta) ? ` <span class="selo-promo">-${desconto(aberta)}%</span>` : "");
  $("peca-economia").hidden = !temPromo(aberta);
  $("peca-economia").textContent = temPromo(aberta) ? `Promoção: você economiza ${dinheiro(aberta.preco - aberta.promocao)}` : "";
  $("peca").classList.toggle("em-promo", temPromo(aberta));
  $("peca-ocasioes").innerHTML = aberta.categorias.map((o) => `<span>${esc(o)}</span>`).join("");
  $("peca-ocasioes").hidden = aberta.categorias.length === 0;
  $("peca-duvida").textContent = esgotada ? "Perguntar se vai voltar" : "Tirar dúvida no WhatsApp";
  $("peca-erro").textContent = esgotada ? "Esta peça esgotou." : "";
  $("peca-cores").hidden = esgotada || aberta.cores.length === 0;
  $("peca-cores").innerHTML = "<legend>Escolha a cor</legend>" + aberta.cores.map((c) => {
    const hex = corDe(c);
    return `<label><input type="radio" name="cor" value="${esc(c)}" ${aberta.cores.length === 1 ? "checked" : ""}><span>${hex ? `<i class="bolinha" style="--cor:${hex}"></i>` : ""}${esc(c)}</span></label>`;
  }).join("");
  $("peca-tamanhos").hidden = esgotada;
  $("peca-tamanhos").innerHTML = "<legend>Escolha o tamanho</legend>" + aberta.tamanhos.map((t) =>
    `<label><input type="radio" name="tamanho" value="${esc(t)}" ${aberta.tamanhos.length === 1 ? "checked" : ""}><span>${esc(t)}</span></label>`).join("");
  $("quero").disabled = esgotada;
  $("quero").textContent = esgotada ? "Esgotada" : "Adicionar à sacola";
  $("peca").showModal();
  $("peca").querySelector(".folha-corpo").scrollTop = 0;
}

$("peca-duvida").addEventListener("click", () => mostrarMensagem(`Oi! Tenho uma dúvida sobre a peça ${aberta.nome}.`));

/* ---------- Galeria da peça: várias fotos e vídeos, passando sozinhas ---------- */

let galeriaTimer;

// Setas da galeria e da foto ampliada: funcionam com mouse comum, toque e teclado, em qualquer modo
const SETA = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function setasGaleria(trilho, aoUsar) {
  const caixa = trilho.parentElement;
  caixa.querySelectorAll(".galeria-seta").forEach((b) => b.remove());
  const total = trilho.children.length;
  let destino = null; // cliques rápidos contam a partir da foto para onde já está indo
  let chegou;
  const ir = (n) => {
    destino = (n + total) % total;
    clearTimeout(chegou);
    chegou = setTimeout(() => (destino = null), 700);
    trilho.scrollTo({ left: destino * trilho.clientWidth, behavior: semMovimento() ? "auto" : "smooth" });
  };
  const passar = (passo) => ir((destino ?? Math.round(trilho.scrollLeft / Math.max(trilho.clientWidth, 1))) + passo);
  if (total > 1) {
    trilho.insertAdjacentHTML("afterend", `
      <button type="button" class="galeria-seta anterior" aria-label="Foto anterior">${SETA("M15 5l-7 7 7 7")}</button>
      <button type="button" class="galeria-seta proxima" aria-label="Próxima foto">${SETA("M9 5l7 7-7 7")}</button>`);
    caixa.querySelector(".galeria-seta.anterior").addEventListener("click", () => { aoUsar?.(); passar(-1); });
    caixa.querySelector(".galeria-seta.proxima").addEventListener("click", () => { aoUsar?.(); passar(1); });
  }
  return {
    ir: (n) => { aoUsar?.(); ir(n); },
    teclas: (e) => {
      const passo = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!passo || total < 2 || e.target.matches("input, video")) return;
      e.preventDefault();
      aoUsar?.();
      passar(passo);
    },
  };
}
const midiasPeca = (p) => [...(p.foto ? [p.foto] : []), ...(Array.isArray(p.midias) ? p.midias : [])].filter(Boolean);

function montarGaleria(p) {
  clearInterval(galeriaTimer);
  const midias = midiasPeca(p);
  const caixa = $("peca-imagem");
  caixa.classList.toggle("varias", midias.length > 1);
  if (!midias.length) { caixa.innerHTML = imagem(p, p.nome); return; }
  caixa.innerHTML = `<div class="galeria-trilho">${midias.map((m, n) => `
    <button type="button" class="galeria-item" data-ver="${n}" aria-label="${ehVideo(m) ? "Ver vídeo com som" : "Ver foto inteira"} (${n + 1} de ${midias.length})">
      ${ehVideo(m)
        ? `<video src="${caminho(m)}" muted playsinline preload="${n ? "none" : "metadata"}"></video><span class="som">${SOM} Toque para ouvir</span>`
        : `<img src="${caminho(m)}" alt="${n ? "" : esc(p.nome)}"${n ? ' loading="lazy"' : ""} decoding="async"${n ? "" : enquadre(p.fotoEnquadre)}>`}
    </button>`).join("")}</div>
    ${midias.length > 1 ? `<div class="galeria-pontos" aria-hidden="true">${midias.map((_, n) => `<span${n ? "" : ' class="ativo"'}></span>`).join("")}</div>` : ""}
    <span class="ampliar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></span>`;
  const trilho = caixa.querySelector(".galeria-trilho");
  const pontos = caixa.querySelectorAll(".galeria-pontos span");
  const atual = () => Math.round(trilho.scrollLeft / Math.max(trilho.clientWidth, 1));
  // Só o vídeo que está à vista toca (sem som); os outros ficam parados
  const tocar = () => {
    const n = atual();
    pontos.forEach((pt, i) => pt.classList.toggle("ativo", i === n));
    trilho.querySelectorAll("video").forEach((v, i, todos) => {
      const item = v.closest(".galeria-item");
      if ([...trilho.children].indexOf(item) === n && !semMovimento()) v.play().catch(() => {});
      else v.pause();
    });
  };
  trilho.addEventListener("scroll", () => { clearTimeout(trilho.parado); trilho.parado = setTimeout(tocar, 120); }, { passive: true });
  setTimeout(tocar, 50);
  // Os controles entram antes: a troca sozinha pode ficar desligada, passar as fotos não
  const parar = () => clearInterval(galeriaTimer);
  const setas = setasGaleria(trilho, parar);
  caixa.onkeydown = setas.teclas;
  pontos.forEach((pt, i) => pt.addEventListener("click", () => setas.ir(i)));
  if (midias.length < 2 || semMovimento()) return;
  // Passa sozinha a cada 3,5 s (vídeo: deixa tocar até 8 s); para de vez quando a cliente mexe na galeria
  let tempo = 0;
  galeriaTimer = setInterval(() => {
    if (document.hidden || !$("peca").open) return;
    tempo += 500;
    const video = trilho.children[atual()]?.querySelector("video");
    const pronto = video && !video.paused ? video.currentTime >= Math.min(video.duration || 8, 8) - 0.3 : tempo >= 3500;
    if (!pronto) return;
    tempo = 0;
    trilho.scrollTo({ left: ((atual() + 1) % midias.length) * trilho.clientWidth, behavior: "smooth" });
  }, 500);
  trilho.addEventListener("pointerdown", parar, { once: true });
  trilho.addEventListener("wheel", parar, { once: true, passive: true });
}

$("peca-imagem").addEventListener("click", (e) => {
  const item = e.target.closest("[data-ver]");
  if (!item || !aberta) return;
  clearInterval(galeriaTimer);
  abrirVisor(midiasPeca(aberta), Number(item.dataset.ver), aberta.nome);
});
$("peca").addEventListener("close", () => {
  clearInterval(galeriaTimer);
  $("peca-imagem").querySelectorAll("video").forEach((v) => v.pause());
});

$("peca-tamanhos").addEventListener("change", () => { $("peca-erro").textContent = ""; });
$("peca-cores").addEventListener("change", () => { $("peca-erro").textContent = ""; });

$("quero").addEventListener("click", () => {
  const tamanho = document.querySelector('input[name="tamanho"]:checked')?.value;
  const cor = document.querySelector('input[name="cor"]:checked')?.value;
  const faltaCor = aberta.cores.length > 0 && !cor;
  if (!tamanho || faltaCor) {
    $("peca-erro").textContent = !tamanho && faltaCor ? "Escolha a cor e o tamanho." : faltaCor ? "Escolha a cor." : "Escolha um tamanho.";
    return;
  }
  const item = sacola.find((i) => i.id === aberta.id && i.tamanho === tamanho && (i.cor || "") === (cor || ""));
  if (item) item.qtd++;
  else sacola.push({ id: aberta.id, tamanho, ...(cor ? { cor } : {}), qtd: 1 });
  const caixa = $("peca-imagem").getBoundingClientRect();
  const fotoSrc = $("peca-imagem").querySelector("img")?.src;
  const peca = aberta;
  $("peca").close();
  voarParaSacola(caixa, fotoSrc).then(() => {
    desenharSacola();
    $("contador").classList.remove("pulsa");
    void $("contador").offsetWidth;
    $("contador").classList.add("pulsa");
    mostrarAdicionada(peca, tamanho, cor);
  });
});

// Uma cópia da foto encolhe e voa até o ícone da sacola
function voarParaSacola(origem, src) {
  if (semMovimento() || !src || !origem.width) return Promise.resolve();
  const alvo = $("abrir-sacola").getBoundingClientRect();
  const lado = Math.min(origem.width, origem.height, 220);
  const ini = { x: origem.left + origem.width / 2 - lado / 2, y: origem.top + origem.height / 2 - lado / 2 };
  const v = document.createElement("img");
  v.src = src;
  v.alt = "";
  v.className = "voando";
  Object.assign(v.style, { left: `${ini.x}px`, top: `${ini.y}px`, width: `${lado}px`, height: `${lado}px` });
  document.body.append(v);
  const dx = alvo.left + alvo.width / 2 - (ini.x + lado / 2);
  const dy = alvo.top + alvo.height / 2 - (ini.y + lado / 2);
  const fim = 24 / lado;
  return v.animate([
    { transform: "translate(0, 0) scale(1)", opacity: 1 },
    { transform: `translate(${dx * 0.35}px, ${dy * 0.55 - 60}px) scale(${0.55})`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(${fim})`, opacity: 0.4 },
  ], { duration: 700, easing: "cubic-bezier(.45, 0, .35, 1)" }).finished.then(() => v.remove(), () => v.remove());
}

function mostrarAdicionada(p, tamanho, cor) {
  $("adicionada-item").innerHTML = `
    <span class="miniatura">${imagem(p)}</span>
    <span><strong>${esc(p.nome)}</strong><span>${variacao(tamanho, cor)}</span><span class="preco">${precoHtml(p)}</span></span>`;
  $("adicionada-resumo").textContent = `Na sacola: ${plural(quantidade(), "peça", "peças")}, ${dinheiro(total())}${aConsultar() ? " + a consultar" : ""}`;
  $("adicionada").showModal();
}
$("continuar").addEventListener("click", () => fechar($("adicionada")));
$("ver-sacola").addEventListener("click", () => {
  $("adicionada").close();
  abrirSacola();
});

// Ao tocar numa peça, a foto "cresce" do cartão até a janela (onde o navegador permite)
document.addEventListener("click", (e) => {
  const alvo = e.target.closest("[data-peca]");
  if (!alvo) return;
  const origem = alvo.querySelector(".imagem") || alvo;
  if (!document.startViewTransition || semMovimento()) return abrirPeca(alvo.dataset.peca);
  origem.style.viewTransitionName = "peca-foto";
  $("peca").classList.add("vt");
  const t = document.startViewTransition(() => {
    origem.style.viewTransitionName = "";
    abrirPeca(alvo.dataset.peca);
    $("peca-imagem").style.viewTransitionName = "peca-foto";
  });
  // A classe "vt" (sem a subida da janela) só sai quando a janela fecha; antes, a janela subia de novo
  t.finished.finally(() => { $("peca-imagem").style.viewTransitionName = ""; });
});
$("peca").addEventListener("close", () => $("peca").classList.remove("vt"));

/* ---------- Catálogo e filtros ---------- */

let categorias = [];

// Categorias e tamanhos marcados nos filtros (pode ser mais de um de cada)
let filtroCategorias = new Set();
let filtroTamanhos = new Set();

// "Promoções" restringe; as outras categorias somam (Festa ou Praia)
const naCategoria = (p) => {
  if (filtroCategorias.has(PROMO) && !temPromo(p)) return false;
  const outras = [...filtroCategorias].filter((c) => c !== PROMO);
  return outras.length === 0 || p.categorias.some((c) => filtroCategorias.has(c));
};
const noTamanho = (p) => filtroTamanhos.size === 0 || p.tamanhos.some((t) => filtroTamanhos.has(t));
// ["P", "M", "G"] vira "P, M e G"
const juntar = (itens, e = "e") => (itens.length < 2 ? itens.join("") : `${itens.slice(0, -1).join(", ")} ${e} ${itens.at(-1)}`);
const filtrar = () => PECAS.filter((p) => naCategoria(p) && noTamanho(p));

function escolherCategoria(valor) {
  if (valor === "Todas") filtroCategorias.clear();
  else if (filtroCategorias.has(valor)) filtroCategorias.delete(valor);
  else filtroCategorias.add(valor);
}

function desenharGrade() {
  const lista = filtrar();
  const marcados = ordenados();
  const cats = categorias.filter((c) => c !== PROMO && filtroCategorias.has(c)).map((c) => c.toLowerCase());
  $("vazio").hidden = lista.length > 0;
  $("contagem").textContent = plural(lista.length, "peça", "peças")
    + (cats.length ? ` de ${juntar(cats, "ou")}` : "")
    + (filtroCategorias.has(PROMO) ? " em promoção" : "")
    + (marcados.length === 1 ? ` no tamanho ${marcados[0]}` : marcados.length ? ` nos tamanhos ${juntar(marcados)}` : "");
  atualizarPronto();
  $("grade").innerHTML = lista.map((p, n) => {
    const esgotada = p.tamanhos.length === 0;
    const promo = !esgotada && temPromo(p);
    const selo = esgotada ? '<span class="selo">Esgotada</span>' : promo ? seloPromo(p) : "";
    return `
    <li class="revelar obs" style="--i:${n % 4}"><button type="button" class="cartao${esgotada ? " esgotada" : ""}${promo ? " em-promo" : ""}" data-peca="${esc(p.id)}">
      <span class="imagem">${imagem(p)}${selo}</span>
      <span class="nome">${esc(p.nome)}</span>
      <span class="preco">${precoHtml(p)}</span>
      ${promo ? `<span class="economia">Economize ${dinheiro(p.preco - p.promocao)}</span>` : ""}
      ${esgotada ? "" : `<span class="info">${esc(p.tamanhos.join(", "))}</span>`}
    </button></li>`;
  }).join("");
  observar($("grade"));
  // Com um filtro só, o "x" dele resolve; com dois ou mais, aparece o "Limpar filtros"
  $("limpar-filtros").hidden = filtroCategorias.size + filtroTamanhos.size < 2 || !lista.length;
  document.querySelectorAll("#filtro-ocasiao button").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.valor === "Todas" ? filtroCategorias.size === 0 : filtroCategorias.has(b.dataset.valor)));
}

document.querySelectorAll("[data-limpar]").forEach((b) => b.addEventListener("click", () => {
  filtroCategorias.clear();
  escolherTamanho("");
  desenharGrade();
  $("filtro-ocasiao").scrollTo({ left: 0, behavior: semMovimento() ? "auto" : "smooth" });
  $("filtro-ocasiao").querySelector("button").focus({ preventScroll: true }); // o botão clicado some
}));

// As pontas da fila de categorias somem aos poucos quando há mais para o lado
function pontasFiltro() {
  const f = $("filtro-ocasiao");
  f.classList.toggle("mais-antes", f.scrollLeft > 4);
  f.classList.toggle("mais-depois", f.scrollLeft + f.clientWidth < f.scrollWidth - 4);
}

// Traz para a vista o filtro tocado que estava cortado
function mostrarFiltro(botao) {
  const f = $("filtro-ocasiao");
  const [b, v] = [botao.getBoundingClientRect(), f.getBoundingClientRect()];
  const folga = 36;
  const falta = b.left < v.left + folga ? b.left - v.left - folga : Math.max(0, b.right - v.right + folga);
  if (falta) f.scrollBy({ left: falta, behavior: semMovimento() ? "auto" : "smooth" });
}

/* ---------- Revelar ao rolar ---------- */

const olheiro = "IntersectionObserver" in window ? new IntersectionObserver((itens) => itens.forEach((i) => {
  if (!i.isIntersecting) return;
  i.target.classList.add("visivel");
  olheiro.unobserve(i.target);
}), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
function observar(raiz = document) {
  raiz.querySelectorAll(".obs:not(.visivel)").forEach((el) => (olheiro ? olheiro.observe(el) : el.classList.add("visivel")));
}

/* ---------- Seletor de tamanho ---------- */

const LETRAS = ["PP", "P", "M", "G", "GG", "XG", "Único"];
const lista = () => $("tamanho-lista");
const opcoes = () => [...lista().querySelectorAll('[role="option"]')];

// Letras primeiro (P, M, G...), depois números em ordem
const posicaoTamanho = (t) => (LETRAS.includes(t) ? LETRAS.indexOf(t) : /^\d+$/.test(t) ? 100 + Number(t) : 10000);
const ordenados = () => [...filtroTamanhos].sort((a, b) => posicaoTamanho(a) - posicaoTamanho(b));

function montarTamanhos() {
  const todos = [...new Set(PECAS.flatMap((p) => p.tamanhos))].sort((a, b) => posicaoTamanho(a) - posicaoTamanho(b));
  const letras = todos.filter((t) => LETRAS.includes(t));
  const numeros = todos.filter((t) => !LETRAS.includes(t) && /^\d+$/.test(t));
  const outros = todos.filter((t) => !LETRAS.includes(t) && !/^\d+$/.test(t));
  let i = 0;
  const opcao = (valor, texto, classe = "") =>
    `<button type="button" role="option" class="${classe}" data-valor="${esc(valor)}" aria-selected="false" style="--i:${i++}" tabindex="-1">${esc(texto)}</button>`;
  const grupo = (itens, nome) => (itens.length
    ? `<div class="grupo" role="group" aria-label="${nome}">${itens.map((t) => opcao(t, t)).join("")}</div>` : "");
  lista().innerHTML = opcao("", "Todos os tamanhos", "todos") + grupo(letras, "Letras") + grupo(numeros, "Números") + grupo(outros, "Outros")
    + `<button type="button" id="tamanho-pronto" class="botao tamanho-pronto" style="--i:${i}"></button>`;
  lista().setAttribute("aria-multiselectable", "true");
  marcarTamanhos();
}

// "Todos" limpa a escolha; os outros ligam e desligam, um de cada vez
function escolherTamanho(valor) {
  if (!valor) filtroTamanhos.clear();
  else if (filtroTamanhos.has(valor)) filtroTamanhos.delete(valor);
  else filtroTamanhos.add(valor);
  marcarTamanhos();
}

function marcarTamanhos() {
  const marcados = ordenados();
  $("tamanho-rotulo").textContent = marcados.length === 0 ? "Tamanho"
    : marcados.length <= 2 ? `Tamanho ${marcados.join(", ")}` : `${marcados.length} tamanhos`;
  $("tamanho-botao").classList.toggle("escolhido", marcados.length > 0);
  $("tamanho-limpar").hidden = marcados.length === 0;
  opcoes().forEach((o) => o.setAttribute("aria-selected",
    o.dataset.valor ? filtroTamanhos.has(o.dataset.valor) : marcados.length === 0));
}

function atualizarPronto() {
  if (!$("tamanho-pronto")) return;
  const n = filtrar().length;
  $("tamanho-pronto").textContent = n ? `Ver ${plural(n, "peça", "peças")}` : "Nenhuma peça";
}

let fecharTimer;
function abrirTamanhos() {
  clearTimeout(fecharTimer);
  lista().hidden = false;
  $("tamanho-botao").setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => lista().classList.add("aberta"));
  (opcoes().find((o) => o.getAttribute("aria-selected") === "true") || opcoes()[0]).focus({ preventScroll: true });
}

function fecharTamanhos(voltarFoco) {
  if (lista().hidden) return;
  lista().classList.remove("aberta");
  $("tamanho-botao").setAttribute("aria-expanded", "false");
  fecharTimer = setTimeout(() => (lista().hidden = true), semMovimento() ? 0 : 220);
  if (voltarFoco) $("tamanho-botao").focus();
}

$("tamanho-botao").addEventListener("click", () => (lista().hidden ? abrirTamanhos() : fecharTamanhos()));
$("tamanho-limpar").addEventListener("click", () => {
  escolherTamanho("");
  desenharGrade();
  fecharTamanhos();
  $("tamanho-botao").focus({ preventScroll: true });
});
$("tamanho-lista").addEventListener("click", (e) => {
  if (e.target.closest("#tamanho-pronto")) {
    fecharTamanhos(true);
    return;
  }
  const o = e.target.closest('[role="option"]');
  if (!o) return;
  escolherTamanho(o.dataset.valor);
  desenharGrade(); // o painel fica aberto para marcar mais tamanhos
});
$("tamanho-lista").addEventListener("keydown", (e) => {
  const itens = opcoes();
  const n = itens.indexOf(document.activeElement);
  const ir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (ir) { e.preventDefault(); itens[(n + ir + itens.length) % itens.length].focus(); }
  if (e.key === "Home") { e.preventDefault(); itens[0].focus(); }
  if (e.key === "End") { e.preventDefault(); itens.at(-1).focus(); }
  if (e.key === "Escape") fecharTamanhos(true);
});
// Fecha quando o foco do teclado sai do seletor
$("tamanho-lista").addEventListener("focusout", (e) => {
  if (e.relatedTarget && !e.relatedTarget.closest(".tamanho")) fecharTamanhos();
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".tamanho")) fecharTamanhos();
});

/* ---------- Capa: alterna as fotos escolhidas no painel (ou as das peças disponíveis) ---------- */

let capaTimer;

function iniciarCapa() {
  const disponivel = (p) => p && p.tamanhos.length;
  // Fotos escolhidas no painel (na ordem dela); sem escolha, todas as peças disponíveis
  const escolhidas = (Array.isArray(CAMPANHA.fotos) ? CAMPANHA.fotos : []).map((c) => {
    const p = PECAS.find((x) => x.id === String(c?.peca || "").replace(/\.json$/, ""));
    const link = disponivel(p) ? { id: p.id, nome: p.nome } : {};
    if (c?.foto) return { foto: c.foto, enq: c.fotoEnquadre, ...link };
    return link.id && p.foto ? { foto: p.foto, enq: p.fotoEnquadre, ...link } : null;
  }).filter(Boolean);
  const slides = escolhidas.length ? escolhidas
    : PECAS.filter((p) => p.foto && disponivel(p)).map((p) => ({ foto: p.foto, id: p.id, nome: p.nome, enq: p.fotoEnquadre }));
  // Sem peças com foto, usa a foto da capa cadastrada no painel
  if (!slides.length && CAMPANHA.foto) slides.push({ foto: CAMPANHA.foto, enq: CAMPANHA.fotoEnquadre });
  const el = $("capa-foto");
  el.hidden = slides.length === 0;
  const varias = slides.length > 1;
  el.innerHTML = slides.map((s, n) => {
    const img = `<img src="${caminho(s.foto)}" alt=""${n ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async" draggable="false"${enquadre(s.enq)}>`;
    const classe = `slide${n ? "" : " ativo"}`;
    return s.id
      ? `<button type="button" class="${classe}" data-peca="${esc(s.id)}" aria-label="Ver ${esc(s.nome)}" tabindex="${n ? -1 : 0}">${img}</button>`
      : `<div class="${classe}">${img}</div>`;
  }).join("") + (varias ? `
    <button type="button" class="capa-seta anterior" aria-label="Foto anterior">${SETA("M15 5l-7 7 7 7")}</button>
    <button type="button" class="capa-seta proxima" aria-label="Próxima foto">${SETA("M9 5l7 7-7 7")}</button>
    <div class="capa-pontos" aria-hidden="true">${slides.map((_, n) => `<span${n ? "" : ' class="ativo"'}></span>`).join("")}</div>` : "");
  clearInterval(capaTimer);
  if (!varias) return;

  const itens = el.querySelectorAll(".slide");
  const pontos = el.querySelectorAll(".capa-pontos span");
  let atual = 0;
  const mostrar = (n) => {
    itens[atual].classList.remove("ativo");
    itens[atual].tabIndex = -1;
    pontos[atual].classList.remove("ativo");
    atual = (n + itens.length) % itens.length;
    itens[atual].classList.add("ativo");
    itens[atual].tabIndex = 0;
    pontos[atual].classList.add("ativo");
  };
  // Troca sozinha; pausa com a aba escondida ou com o mouse sobre a foto
  const automatico = () => {
    clearInterval(capaTimer);
    if (semMovimento()) return;
    capaTimer = setInterval(() => {
      if (!document.hidden && !el.matches(":hover")) mostrar(atual + 1);
    }, 4500);
  };
  const ir = (passo) => { mostrar(atual + passo); automatico(); };
  // As setas aparecem com o mouse em cima ou depois de um toque na foto, e somem sozinhas.
  // Sem a troca automática, elas ficam sempre à vista.
  let esconderTimer;
  const mostrarSetas = () => {
    el.classList.add("controles");
    clearTimeout(esconderTimer);
    if (semMovimento()) return;
    esconderTimer = setTimeout(() => el.classList.remove("controles"), 4000);
  };
  el.querySelector(".anterior").addEventListener("click", () => { ir(-1); mostrarSetas(); });
  el.querySelector(".proxima").addEventListener("click", () => { ir(1); mostrarSetas(); });
  // Primeiro toque na foto mostra as setas; com elas à vista, o toque abre a peça
  el.addEventListener("click", (e) => {
    if (el.classList.contains("controles") || e.pointerType === "mouse" || !e.target.closest(".slide")) return;
    e.stopPropagation();
    e.preventDefault();
    mostrarSetas();
  }, { capture: true });

  // Deslizar o dedo para o lado também troca a foto
  let inicio = null;
  el.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") inicio = e.clientX; });
  el.addEventListener("pointercancel", () => (inicio = null));
  el.addEventListener("pointerup", (e) => {
    if (inicio === null) return;
    const d = e.clientX - inicio;
    inicio = null;
    if (Math.abs(d) < 40) return;
    ir(d < 0 ? 1 : -1);
    const bloquear = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    el.addEventListener("click", bloquear, { capture: true, once: true });
    setTimeout(() => el.removeEventListener("click", bloquear, { capture: true }), 0);
  });
  if (semMovimento()) mostrarSetas();
  automatico();
}

/* ---------- Arara: as peças balançam quando a barra se move ---------- */

function fisicaArara() {
  const trilho = document.querySelector(".arara");
  const pecas = [...trilho.querySelectorAll("button")];
  if (!pecas.length) return;
  // Cada peça com um "peso" diferente, para não balançarem iguais
  const estado = pecas.map((_, i) => ({ angulo: 0, vel: 0, peso: 0.8 + (i % 3) * 0.15 }));
  const PASSO = 1000 / 120; // a conta anda sempre no mesmo ritmo, em telas de 60 ou de 120 Hz
  const INCLINACAO = semMovimento() ? 3 : 11; // graus que a roupa fica para trás com a barra correndo
  let rodando = false;
  let ultimoT = 0;
  let ultimoX = 0;
  let sobra = 0;
  let barra = 0; // velocidade da barra (px/ms), suavizada

  const quadro = (t) => {
    const dt = Math.min(t - ultimoT, 50);
    if (dt <= 0) return requestAnimationFrame(quadro); // o primeiro quadro pode vir com a hora de antes do acordar
    ultimoT = t;
    const x = trilho.scrollLeft;
    barra += ((x - ultimoX) / dt - barra) * (1 - Math.exp(-dt / 60));
    ultimoX = x;

    // A barra anda para um lado e a roupa fica para trás. Quanto mais rápido, mais inclina,
    // mas o tanh nunca deixa passar do limite: passada muito rápida não vira tranco.
    const alvo = -INCLINACAO * Math.tanh(barra * 0.45);
    for (sobra += dt; sobra >= PASSO; sobra -= PASSO) {
      for (const s of estado) {
        s.vel += (0.0125 * (alvo - s.angulo)) / s.peso; // mola: puxa para a inclinação do momento
        s.vel *= 0.962;                                 // atrito: para aos poucos
        s.angulo += s.vel;
      }
    }

    const parado = Math.abs(barra) < 0.01 && estado.every((s) => Math.abs(s.angulo) < 0.05 && Math.abs(s.vel) < 0.02);
    estado.forEach((s, i) => {
      if (parado) s.angulo = s.vel = 0;
      pecas[i].style.transform = parado ? "" : `rotate(${(15 * Math.tanh(s.angulo / 15)).toFixed(2)}deg)`;
    });
    rodando = !parado;
    if (rodando) requestAnimationFrame(quadro);
  };

  const acordar = () => {
    if (rodando) return;
    rodando = true;
    ultimoT = performance.now();
    sobra = barra = 0;
    requestAnimationFrame(quadro);
  };

  // A rolagem só acorda a conta; a velocidade é medida uma vez por quadro
  ultimoX = trilho.scrollLeft;
  trilho.addEventListener("scroll", acordar, { passive: true });

  pecas.forEach((p, i) => p.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || semMovimento()) return;
    estado[i].vel += 0.6 / estado[i].peso;
    acordar();
  }));

  // No computador, dá para arrastar a arara com o mouse
  let arrasto = null;
  trilho.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button === 0) arrasto = { x: e.clientX, inicio: trilho.scrollLeft, moveu: false };
  });
  addEventListener("pointermove", (e) => {
    if (!arrasto) return;
    const d = e.clientX - arrasto.x;
    if (!arrasto.moveu && Math.abs(d) > 5) {
      arrasto.moveu = true;
      trilho.classList.add("arrastando");
    }
    if (arrasto.moveu) trilho.scrollLeft = arrasto.inicio - d;
  });
  addEventListener("pointerup", () => {
    if (!arrasto) return;
    const moveu = arrasto.moveu;
    arrasto = null;
    trilho.classList.remove("arrastando");
    if (!moveu) return;
    // Arrastar não conta como toque na peça
    const bloquear = (e) => { e.stopPropagation(); e.preventDefault(); };
    trilho.addEventListener("click", bloquear, { capture: true, once: true });
    setTimeout(() => trilho.removeEventListener("click", bloquear, { capture: true }), 0);
  });
}

/* ---------- Depoimentos ---------- */

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nota = (d) => Math.max(1, Math.min(5, Math.round(Number(d.estrelas) || 5)));
const midiasDe = (d) => (Array.isArray(d.midias) ? d.midias : d.midias ? [d.midias] : []).filter(Boolean);
const ehVideo = (m) => /\.(mp4|webm|mov)$/i.test(m);
const SOM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const PLAY = '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
const MOSTRAR = 3; // miniaturas no cartão; o resto abre no visor

function estrelas(n) {
  return `<span class="estrelas" role="img" aria-label="${n} de 5 estrelas">${"★".repeat(n)}<span>${"★".repeat(5 - n)}</span></span>`;
}

// As aspas ficam grudadas na primeira e na última palavra, para nunca sobrarem sozinhas numa linha
function comAspas(texto) {
  const p = String(texto || "").trim().split(/\s+/);
  if (p.length === 1) return `<span class="abre fecha">${esc(p[0])}</span>`;
  return `<span class="abre">${esc(p[0])}</span> ${esc(p.slice(1, -1).join(" "))} <span class="fecha">${esc(p.at(-1))}</span>`;
}

function depoimento(d, n) {
  const perfil = d.foto
    ? `<img class="avatar" src="${caminho(d.foto)}" alt="" loading="lazy"${enquadre(d.fotoEnquadre)}>`
    : `<span class="avatar" aria-hidden="true">${esc(String(d.nome || "?").trim().charAt(0).toUpperCase())}</span>`;
  const usuario = String(d.instagram || "").replace(/^@/, "");
  const insta = /^[A-Za-z0-9._]+$/.test(usuario)
    ? `<a href="#" target="_blank" rel="noopener">@${esc(usuario)}</a>` : "";
  // O nome do arquivo começa pela data do cadastro (2026-12-10-...)
  const data = /^(\d{4})-(\d{2})/.exec(d.id || "");
  const quando = data ? `${MESES[Number(data[2]) - 1]} de ${data[1]}` : "";
  const midias = midiasDe(d);
  const miniaturas = midias.slice(0, MOSTRAR).map((m, i) => {
    const resto = i === MOSTRAR - 1 && midias.length > MOSTRAR ? `<span class="resto">+${midias.length - MOSTRAR}</span>` : "";
    const capa = ehVideo(m)
      ? `<video src="${caminho(m)}#t=0.1" preload="metadata" muted playsinline></video>${PLAY}`
      : `<img src="${caminho(m)}" alt="" loading="lazy" onerror="this.closest('button').remove()">`;
    return `<button type="button" data-depoimento="${n}" data-midia="${i}" aria-label="Ver ${ehVideo(m) ? "vídeo" : "foto"} ${i + 1} de ${midias.length}">${capa}${resto}</button>`;
  }).join("");
  return `
    <li class="depoimento">
      <div class="autora">
        ${perfil}
        <span class="quem">
          <strong>${esc(d.nome)}</strong>
          ${d.cidade || insta ? `<small>${[d.cidade ? esc(d.cidade) : "", insta].filter(Boolean).join(", ")}</small>` : ""}
        </span>
        ${estrelas(nota(d))}
      </div>
      <blockquote>${comAspas(d.texto)}</blockquote>
      ${miniaturas ? `<div class="midias">${miniaturas}</div>` : ""}
      ${quando ? `<p class="quando">Avaliação de ${quando}</p>` : ""}
    </li>`;
}

function desenharDepoimentos() {
  $("clientes").hidden = DEPOIMENTOS.length === 0;
  if (!DEPOIMENTOS.length) return;
  const media = DEPOIMENTOS.reduce((s, d) => s + nota(d), 0) / DEPOIMENTOS.length;
  $("media-notas").innerHTML = `${estrelas(Math.round(media))} <strong>${media.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong> de 5, em ${plural(DEPOIMENTOS.length, "avaliação", "avaliações")}`;
  $("depoimentos").innerHTML = DEPOIMENTOS.map(depoimento).join("");
}

// Visor: fotos inteiras e vídeos com som, passando para o lado (peças e depoimentos)
function abrirVisor(midias, inicio, nome) {
  const trilho = $("visor-trilho");
  trilho.innerHTML = midias.map((m) => `<figure>${ehVideo(m)
    ? `<video src="${caminho(m)}" controls playsinline preload="metadata"></video>`
    : `<img src="${caminho(m)}" alt="${esc(nome)}" decoding="async">`}</figure>`).join("");
  // O vídeo que sai da tela para; o que entra começa a tocar, com som
  const contar = () => {
    const atual = Math.round(trilho.scrollLeft / trilho.clientWidth);
    $("visor-conta").textContent = midias.length > 1 ? `${atual + 1} de ${midias.length}` : "";
    trilho.querySelectorAll("figure").forEach((fig, i) => {
      const v = fig.querySelector("video");
      if (!v) return;
      if (i === atual) v.play().catch(() => {});
      else v.pause();
    });
  };
  trilho.onscroll = () => { clearTimeout(trilho.parado); trilho.parado = setTimeout(contar, 120); };
  $("visor").onkeydown = setasGaleria(trilho).teclas;
  $("visor").showModal();
  // Espera a janela ganhar tamanho para ir direto à foto tocada
  requestAnimationFrame(() => {
    trilho.scrollTo({ left: trilho.clientWidth * inicio, behavior: "instant" });
    contar();
  });
}

$("depoimentos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-midia]");
  if (!b) return;
  const d = DEPOIMENTOS[Number(b.dataset.depoimento)];
  abrirVisor(midiasDe(d), Number(b.dataset.midia), `Foto enviada por ${d.nome}`);
});
// Fechar o visor pausa o vídeo
$("visor").addEventListener("close", () => { $("visor-trilho").innerHTML = ""; });

/* ---------- Carga dos dados ---------- */

function iniciar([loja, pecas, depoimentos, arara]) {
  LOJA = loja;
  CAMPANHA = loja.campanha || {};
  DEPOIMENTOS = depoimentos;
  // O painel pode omitir campos vazios
  // Com a chave "Esgotada" ligada, a peça fica sem tamanhos à venda (os cadastrados voltam ao desligar)
  PECAS = pecas.map((p) => ({ ...p, id: p.id || p.nome, tamanhos: (!p.esgotada && p.tamanhos) || [], categorias: p.categorias || p.ocasioes || [], cores: Array.isArray(p.cores) ? p.cores.map(String) : [] }));
  // Esgotadas sempre no fim, mantendo a ordem do catálogo entre as demais
  PECAS.sort((x, y) => (x.tamanhos.length === 0) - (y.tamanhos.length === 0));
  sacola = lerSacola();

  // "Promoções" só aparece quando alguma peça está com desconto
  categorias = ["Todas", ...(PECAS.some(temPromo) ? [PROMO] : []), ...new Set(PECAS.flatMap((p) => p.categorias))];
  // O "x" aparece no filtro marcado: tocar de novo tira
  const XIS = '<svg class="xis" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg>';
  $("filtro-ocasiao").innerHTML = categorias.map((o) => o === PROMO
    ? `<button type="button" class="chip-promo" data-valor="${esc(o)}"><span aria-hidden="true">%</span>${esc(o)}${XIS}</button>`
    : `<button type="button" data-valor="${esc(o)}">${esc(o)}${o === "Todas" ? "" : XIS}</button>`).join("");
  $("filtro-ocasiao").addEventListener("scroll", pontasFiltro, { passive: true });
  // A fila muda de largura com a tela e com o botão de tamanho; os filtros, com o "x"
  if ("ResizeObserver" in window) {
    const medir = new ResizeObserver(pontasFiltro);
    [$("filtro-ocasiao"), ...$("filtro-ocasiao").children].forEach((el) => medir.observe(el));
  }
  $("filtro-ocasiao").addEventListener("click", (e) => {
    const botao = e.target.closest("button");
    if (!botao) return;
    escolherCategoria(botao.dataset.valor);
    desenharGrade();
    setTimeout(() => mostrarFiltro(botao), semMovimento() ? 0 : 220); // depois que o "x" abriu
  });

  montarTamanhos();

  /* ---------- Capa ---------- */

  const titulo = CAMPANHA.titulo || "Point Beauty";
  $("campanha-titulo").innerHTML = titulo.split(/\s+/).map((p, i) => `<span class="palavra" style="--i:${i}">${esc(p)}</span>`).join(" ");
  // Pequenos brilhos dourados piscando sobre a capa
  document.querySelector(".capa").insertAdjacentHTML("beforeend", `<div class="brilhos" aria-hidden="true">${Array.from({ length: 14 }, (_, i) =>
    `<span style="left:${(i * 53 + 7) % 96}%;top:${(i * 37 + 11) % 88}%;--t:${(1.4 + (i % 5) * 0.35).toFixed(2)};--d:${((i * 0.73) % 4).toFixed(2)}s"></span>`).join("")}</div>`);
  $("campanha-texto").textContent = CAMPANHA.texto || "";
  iniciarCapa();
  const pedida = CAMPANHA.categoria || CAMPANHA.ocasiao;
  const categoriaCapa = categorias.includes(pedida) && pedida !== "Todas" ? pedida : "";
  $("ver-looks").textContent = categoriaCapa ? `Ver looks de ${categoriaCapa.toLowerCase()}` : "Ver looks";
  $("ver-looks").addEventListener("click", () => {
    filtroCategorias = new Set(categoriaCapa ? [categoriaCapa] : []);
    escolherTamanho("");
    desenharGrade();
    irPara("pecas");
  });

  const CABIDE = '<svg class="cabide" viewBox="0 0 100 44" aria-hidden="true"><path d="M50 22v-6q9-2 7-9t-12-3M50 22L8 41h84z"/></svg>';
  // Peças dos cabides: as escolhidas no painel, na ordem dele; sem escolha, as 8 primeiras disponíveis.
  // Esgotadas não vão para a arara.
  const escolhidas = (arara?.pecas || []).map((c) => buscar(String(c).split("/").pop().replace(/\.json$/, ""))).filter((p) => p?.tamanhos.length);
  const naArara = escolhidas.length ? escolhidas : PECAS.filter((p) => p.tamanhos.length).slice(0, 8);
  $("arara").innerHTML = naArara.map((p) => `
    <li><button type="button" data-peca="${esc(p.id)}">${CABIDE}
      <span class="imagem">${imagem(p)}${temPromo(p) ? seloPromo(p) : ""}</span>
      <span class="nome">${esc(p.nome)}</span>
      <span class="preco">${precoHtml(p)}</span>
    </button></li>`).join("");
  $("arara").querySelectorAll("li").forEach((li, i) => li.style.setProperty("--i", i));
  fisicaArara();

  /* ---------- Loja ---------- */

  // Frase da loja (abaixo dos cabides e no rodapé); vazia, some
  for (const id of ["frase-arara", "frase-rodape"]) {
    $(id).textContent = LOJA.frase || "";
    $(id).hidden = !LOJA.frase;
  }

  const perguntar = "Pergunte pelo WhatsApp.";
  $("endereco").textContent = LOJA.endereco;
  $("horario").textContent = LOJA.horario || perguntar;
  $("pagamentos").textContent = LOJA.pagamentos || perguntar;
  $("entrega").textContent = LOJA.entregaTroca || perguntar;
  foto("loja-foto", LOJA.fotoLoja, "Interior da loja Point Beauty", LOJA.fotoLojaEnquadre);
  foto("faixa", LOJA.faixa, "Você é a própria ocasião especial, não se deixe para depois.");
  $("loja-whats").addEventListener("click", () => mostrarMensagem("Oi! Vim do seu site da Point Beauty."));

  desenharDepoimentos();

  // Faixa de promoção: só aparece quando há peça com desconto
  const emPromo = PECAS.filter((p) => p.tamanhos.length && temPromo(p));
  $("faixa-promo").hidden = emPromo.length === 0;
  if (emPromo.length) {
    const ate = Math.max(...emPromo.map(desconto));
    const frase = `Promoção: até ${ate}% de desconto em ${plural(emPromo.length, "peça selecionada", "peças selecionadas")}`;
    $("faixa-promo-texto").textContent = `${frase}. Toque para ver.`;
    const item = `<span>${esc(frase)}</span><b>Ver promoções</b>`;
    $("faixa-promo").querySelector(".faixa-promo-trilho").innerHTML = `<span class="faixa-promo-grupo">${item.repeat(3)}</span>`.repeat(2);
    $("faixa-promo").addEventListener("click", () => {
      filtroCategorias = new Set([PROMO]);
      escolherTamanho("");
      desenharGrade();
      irPara("pecas");
    });
  }

  // Seções, depoimentos e loja aparecem ao rolar
  document.querySelectorAll(".secao, .arara-secao, .faixa, .depoimento, .clientes-topo").forEach((el) => el.classList.add("obs"));
  document.querySelectorAll(".depoimento").forEach((el, i) => { el.classList.add("revelar"); el.style.setProperty("--i", i % 3); });
  observar();
  const topo = document.querySelector(".topo");
  const rolou = () => topo.classList.toggle("rolou", scrollY > 8);
  addEventListener("scroll", rolou, { passive: true });
  rolou();

  desenharGrade();
  desenharSacola();
}

iniciar([DADOS.loja, DADOS.pecas, [], DADOS.arara]);
