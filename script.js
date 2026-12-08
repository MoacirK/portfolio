const raiz = document.documentElement;
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const temMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
// Aparelho fraco (poucos núcleos ou pouca memória): usa a versão mais leve das animações
const aparelhoFraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
if (aparelhoFraco) document.documentElement.classList.add('leve');

// ---------- Faixas de ferramentas: duplica os itens para o movimento não ter fim ----------
// Cada metade do trilho precisa ser mais larga que a tela; senão, em telas largas,
// sobra um buraco no fim da faixa antes do movimento recomeçar.
if (!menosMovimento) {
  const larguraAlvo = Math.max(innerWidth, screen.width || 0) * 1.15;
  document.querySelectorAll('.faixa__trilho').forEach((trilho) => {
    const itens = [...trilho.children];
    const vao = parseFloat(getComputedStyle(trilho).columnGap) || 0;
    const conjunto = trilho.scrollWidth + vao;
    const vezes = Math.max(1, Math.ceil(larguraAlvo / conjunto)); // conjuntos por metade
    for (let i = 1; i < vezes * 2; i++) {
      itens.forEach((item) => {
        const copia = item.cloneNode(true);
        copia.setAttribute('aria-hidden', 'true');
        copia.removeAttribute('tabindex');
        trilho.appendChild(copia);
      });
    }
    // mantém a mesma velocidade, não importa quantas cópias entraram
    const base = parseFloat(getComputedStyle(trilho).animationDuration) || 45;
    trilho.style.animationDuration = `${base * vezes}s`;
  });
}

// ---------- Idioma (português / inglês) ----------
const botoesIdioma = document.querySelectorAll('#idioma button');
const originais = new Map(); // guarda o texto em português de cada elemento
const ATRIBUTOS = [['i18nAria', 'aria-label'], ['i18nTitle', 'title'], ['i18nAlt', 'alt']];
const META_PT = {
  titulo: document.title,
  descricao: document.querySelector('meta[name="description"]').content,
};

document.querySelectorAll('[data-i18n]').forEach((el) => originais.set(el, el.textContent));
ATRIBUTOS.forEach(([chave, attr]) => {
  document.querySelectorAll(`[data-${chave.replace(/[A-Z]/g, (l) => '-' + l.toLowerCase())}]`)
    .forEach((el) => originais.set(el.dataset[chave] + '|' + attr, el.getAttribute(attr)));
});

let idioma = localStorage.getItem('idioma') === 'en' ? 'en' : 'pt';

function aplicarIdioma(novo) {
  idioma = novo;
  const en = novo === 'en';
  raiz.lang = en ? 'en' : 'pt-BR';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const chave = el.dataset.i18n;
    el.textContent = en && TRADUCOES_EN[chave] ? TRADUCOES_EN[chave] : originais.get(el);
  });
  ATRIBUTOS.forEach(([chave, attr]) => {
    document.querySelectorAll(`[data-${chave.replace(/[A-Z]/g, (l) => '-' + l.toLowerCase())}]`).forEach((el) => {
      const k = el.dataset[chave];
      el.setAttribute(attr, en && TRADUCOES_EN[k] ? TRADUCOES_EN[k] : originais.get(k + '|' + attr));
    });
  });

  document.title = en ? META_EN.titulo : META_PT.titulo;
  document.querySelector('meta[name="description"]').content = en ? META_EN.descricao : META_PT.descricao;
  botoesIdioma.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === novo)));
  // mensagem pronta do WhatsApp no idioma escolhido
  const mensagem = en
    ? 'Hi, Kauan! I saw your portfolio and would like a quote.'
    : 'Olá, Kauan! Vi seu portfólio e quero pedir um orçamento.';
  document.querySelectorAll('[data-whatsapp]').forEach((a) => {
    a.href = `https://wa.me/5587996211083?text=${encodeURIComponent(mensagem)}`;
  });
  aplicarTema(raiz.dataset.theme);
}

botoesIdioma.forEach((botao) => botao.addEventListener('click', () => {
  const novo = botao.dataset.lang;
  if (novo === idioma) return;
  localStorage.setItem('idioma', novo);
  document.body.classList.add('trocando');
  setTimeout(() => {
    aplicarIdioma(novo);
    document.body.classList.remove('trocando');
  }, menosMovimento ? 0 : 180);
}));

// ---------- Tema claro / escuro ----------
const botaoTema = document.getElementById('tema');
const corMeta = document.querySelector('meta[name="theme-color"]');

function aplicarTema(tema) {
  raiz.dataset.theme = tema;
  const rotulos = idioma === 'en'
    ? { dark: 'Switch to light theme', light: 'Switch to dark theme' }
    : { dark: 'Mudar para tema claro', light: 'Mudar para tema escuro' };
  botaoTema.setAttribute('aria-label', rotulos[tema]);
  corMeta.setAttribute('content', tema === 'dark' ? '#0E1331' : '#DDE7F3');
}

botaoTema.addEventListener('click', () => {
  const novo = raiz.dataset.theme === 'dark' ? 'light' : 'dark';
  aplicarTema(novo);
  localStorage.setItem('tema', novo);
});

aplicarIdioma(idioma);

// ---------- Cargos que se escrevem sozinhos no topo ----------
const rotativo = document.getElementById('rotativo');
const CARGOS = [
  'Web Developer',
  'AI Automation Engineer',
  'AI Solutions Engineer',
  'Full Stack AI Developer',
];
if (menosMovimento) {
  rotativo.textContent = 'Web Developer & AI Automation Engineer';
} else {
  let i = 0;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  (async function ciclo() {
    await esperar(1600);
    for (;;) {
      const atual = CARGOS[i];
      for (let n = atual.length; n >= 0; n--) { rotativo.textContent = atual.slice(0, n); await esperar(28); }
      i = (i + 1) % CARGOS.length;
      const prox = CARGOS[i];
      await esperar(220);
      for (let n = 1; n <= prox.length; n++) { rotativo.textContent = prox.slice(0, n); await esperar(55); }
      await esperar(2200);
    }
  })();
}

// ---------- Painel que encolhe e abre por proximidade ----------
const painel = document.getElementById('painel');
const DISTANCIA = 110; // px ao redor do painel que contam como "perto"
let timerFechar;
let ultimoScroll = scrollY;

function abrir(aberto) {
  clearTimeout(timerFechar);
  if (aberto) {
    painel.dataset.aberto = 'true';
  } else {
    // pequeno atraso para não piscar quando o mouse passa rápido
    timerFechar = setTimeout(() => { painel.dataset.aberto = 'false'; }, 250);
  }
}

if (temMouse) {
  document.addEventListener('mousemove', (e) => {
    if (painel.contains(document.activeElement) && document.activeElement !== document.body) return abrir(true);
    const r = painel.getBoundingClientRect();
    const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
    const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
    const perto = Math.hypot(dx, dy) < DISTANCIA || e.clientY < 40;
    if (perto) abrir(true);
    else if (painel.dataset.aberto === 'true') abrir(false);
  });
  document.addEventListener('mouseleave', () => abrir(false));
} else {
  // Em telas de toque: começa aberto, recolhe sozinho depois de um tempo
  // ou ao rolar; um toque no painel abre de novo, um toque fora fecha.
  let timerToque;
  const recolherDepois = (ms = 2600) => {
    clearTimeout(timerToque);
    timerToque = setTimeout(() => { painel.dataset.aberto = 'false'; }, ms);
  };
  recolherDepois();
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - ultimoScroll) > 6 && painel.dataset.aberto === 'true') {
      clearTimeout(timerToque);
      painel.dataset.aberto = 'false';
    }
    ultimoScroll = y;
  }, { passive: true });
  painel.addEventListener('click', (e) => {
    if (painel.dataset.aberto === 'false' && !e.target.closest('button')) {
      e.preventDefault();
      abrir(true);
      recolherDepois(4000);
    } else {
      recolherDepois(e.target.closest('a') ? 900 : 4000);
    }
  });
  document.addEventListener('click', (e) => {
    if (!painel.contains(e.target) && painel.dataset.aberto === 'true') {
      clearTimeout(timerToque);
      painel.dataset.aberto = 'false';
    }
  });
}

// Navegação por teclado sempre abre o painel
painel.addEventListener('focusin', () => { if (temMouse) abrir(true); });

// Começa aberto e encolhe sozinho depois de um tempo, mostrando o comportamento
setTimeout(() => { if (temMouse && !painel.matches(':hover')) abrir(false); }, 2200);

// ---------- Progresso de leitura e seção ativa ----------
const barra = document.getElementById('progresso');
function atualizarProgresso() {
  const total = document.documentElement.scrollHeight - innerHeight;
  barra.style.transform = `scaleX(${total > 0 ? scrollY / total : 0})`;
}
let pedidoProgresso = 0;
addEventListener('scroll', () => {
  if (!pedidoProgresso) pedidoProgresso = requestAnimationFrame(() => { pedidoProgresso = 0; atualizarProgresso(); });
}, { passive: true });
atualizarProgresso();

const links = [...document.querySelectorAll('.painel__links a')];
const secoes = links.map((a) => document.querySelector(a.getAttribute('href')));
const observador = new IntersectionObserver((entradas) => {
  entradas.forEach((ent) => {
    if (!ent.isIntersecting) return;
    links.forEach((a) => {
      const ativo = a.getAttribute('href') === '#' + ent.target.id;
      a.classList.toggle('ativo', ativo);
      if (ativo) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });
secoes.forEach((s) => s && observador.observe(s));

// ---------- Elementos que aparecem ao rolar ----------
const revelaveis = document.querySelectorAll('.revela');
if (menosMovimento || !('IntersectionObserver' in window)) {
  revelaveis.forEach((el) => el.classList.add('visivel'));
} else {
  // irmãos aparecem em sequência, um pouco depois do outro
  revelaveis.forEach((el) => {
    const irmaos = [...el.parentElement.children].filter((c) => c.classList.contains('revela'));
    el.style.setProperty('--atraso', `${irmaos.indexOf(el) * 90}ms`);
  });
  const obsRevela = new IntersectionObserver((entradas) => {
    entradas.forEach((ent) => {
      if (ent.isIntersecting) {
        ent.target.classList.add('visivel');
        obsRevela.unobserve(ent.target);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  revelaveis.forEach((el) => obsRevela.observe(el));
}

// ---------- Efeitos que seguem o mouse ----------
if (temMouse && !menosMovimento) {
  // Foto e luz do topo acompanham o mouse
  const hero = document.querySelector('.hero');
  const foto = document.getElementById('foto');
  const luz = document.querySelector('.hero__luz');
  let dentro = false;
  // Escuta a página toda (não só o bloco central), para a luz seguir o mouse até as laterais da tela
  let ultimoMouse = null, pedidoMouse = 0;
  document.addEventListener('mousemove', (e) => {
    ultimoMouse = e;
    if (!pedidoMouse) pedidoMouse = requestAnimationFrame(moverHero);
  }, { passive: true });
  function moverHero() {
    pedidoMouse = 0;
    const e = ultimoMouse;
    const r = hero.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) {
      if (dentro) {
        dentro = false;
        foto.style.setProperty('--px', '0px');
        foto.style.setProperty('--py', '0px');
        foto.style.setProperty('--rot', '0deg');
        luz.style.opacity = '0';
      }
      return;
    }
    dentro = true;
    const x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
    const y = (e.clientY - r.top) / r.height - 0.5;
    foto.style.setProperty('--px', `${x * -18}px`);
    foto.style.setProperty('--py', `${y * -10}px`);
    foto.style.setProperty('--rot', `${x * 3}deg`);
    const rl = luz.getBoundingClientRect();
    luz.style.setProperty('--lx', `${e.clientX - rl.left}px`);
    luz.style.setProperty('--ly', `${e.clientY - rl.top}px`);
    luz.style.opacity = '1';
  }
  document.addEventListener('mouseleave', () => { luz.style.opacity = '0'; dentro = false; });

  // Botões magnéticos
  document.querySelectorAll('.magnetico').forEach((b) => {
    b.addEventListener('mousemove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.25}px ${(e.clientY - r.top - r.height / 2) * 0.35}px`;
    });
    b.addEventListener('mouseleave', () => { b.style.translate = '0 0'; });
  });

  // Luz que segue o cursor dentro dos cartões
  document.querySelectorAll('.luz-cursor').forEach((c) => {
    c.addEventListener('mousemove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // Imagens dos projetos inclinam em 3D
  document.querySelectorAll('.inclina').forEach((c) => {
    c.addEventListener('mousemove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${y * -8}deg)`;
    });
    c.addEventListener('mouseleave', () => { c.style.transform = ''; });
  });
}

// ---------- Ano no rodapé ----------
document.getElementById('ano').textContent = new Date().getFullYear();

// ---------- Parallax do topo ao rolar ----------
if (!menosMovimento) {
  const nome = document.querySelector('.hero__nome');
  const textoHero = document.querySelector('.hero__texto');
  let pedido = 0;
  addEventListener('scroll', () => {
    if (pedido) return;
    pedido = requestAnimationFrame(() => {
      pedido = 0;
      const y = Math.min(scrollY, innerHeight);
      nome.style.transform = `translateY(${y * 0.35}px)`;
      nome.style.opacity = String(1 - y / (innerHeight * 0.9));
      // no celular o texto fica parado, senão encosta na seção de baixo
      textoHero.style.transform = innerWidth > 900 ? `translateY(${y * 0.15}px)` : '';
    });
  }, { passive: true });
}

// ---------- Abas de "O que eu faço" ----------
(() => {
  const abas = [...document.querySelectorAll('.atua__aba')];
  if (!abas.length) return;
  function selecionar(aba, focar) {
    abas.forEach((a) => {
      const ativa = a === aba;
      a.setAttribute('aria-selected', String(ativa));
      a.tabIndex = ativa ? 0 : -1;
      document.getElementById(a.getAttribute('aria-controls')).hidden = !ativa;
    });
    if (focar) aba.focus();
    // no celular as abas ficam numa linha rolável: traz a aba escolhida para a vista
    const lista = aba.parentElement;
    if (lista.scrollWidth > lista.clientWidth) {
      lista.scrollTo({ left: aba.offsetLeft - lista.offsetLeft - 20, behavior: menosMovimento ? 'auto' : 'smooth' });
    }
  }
  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => selecionar(aba));
    // no computador, passar o mouse já troca o painel
    if (temMouse) aba.addEventListener('mouseenter', () => { if (aba.getAttribute('aria-selected') !== 'true') selecionar(aba); });
    aba.addEventListener('keydown', (e) => {
      const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (passo) { e.preventDefault(); selecionar(abas[(i + passo + abas.length) % abas.length], true); }
      if (e.key === 'Home') { e.preventDefault(); selecionar(abas[0], true); }
      if (e.key === 'End') { e.preventDefault(); selecionar(abas[abas.length - 1], true); }
    });
  });

  // Clicar no cartão vira ele por inteiro, como uma carta: a área atual fica
  // na frente e a próxima no verso. O giro de 180° é um movimento só, sem pausa.
  const caixa = document.querySelector('.atua__paineis');
  const palco = caixa.parentElement;
  const DURACAO = 1000;
  let girando = false;

  // cópia do cartão para servir de face da carta durante o giro
  function face(lado) {
    const f = caixa.cloneNode(true);
    f.removeAttribute('title');
    f.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    f.classList.add('atua__face', `atua__face--${lado}`);
    const luz = document.createElement('span');
    luz.className = 'atua__sombra';
    f.append(luz);
    if (lado === 'verso') {
      const brilho = document.createElement('span');
      brilho.className = 'atua__reflexo';
      f.append(brilho);
    }
    return f;
  }

  caixa.addEventListener('click', async (e) => {
    if (girando || e.target.closest('a, button')) return;
    const atual = abas.findIndex((a) => a.getAttribute('aria-selected') === 'true');
    const proxima = abas[(atual + 1) % abas.length];
    if (menosMovimento) { selecionar(proxima); return; }
    girando = true;
    try {
      const rPalco = palco.getBoundingClientRect();
      const rCaixa = caixa.getBoundingClientRect();
      const alturaAntes = caixa.offsetHeight;
      const frente = face('frente');
      selecionar(proxima);
      caixa.getAnimations({ subtree: true }).forEach((a) => { // verso já pronto, sem entrada
        if (a.effect && a.effect.getComputedTiming().endTime !== Infinity) a.finish();
      });
      const alturaDepois = caixa.offsetHeight;
      const verso = face('verso');

      const carta = document.createElement('div');
      carta.className = 'atua__carta';
      carta.setAttribute('aria-hidden', 'true');
      carta.style.cssText = `left:${rCaixa.left - rPalco.left}px; top:${rCaixa.top - rPalco.top}px; width:${rCaixa.width}px;`;
      frente.style.height = `${alturaAntes}px`;
      verso.style.height = `${alturaDepois}px`;
      carta.append(frente, verso);
      if (getComputedStyle(palco).position === 'static') palco.style.position = 'relative';
      palco.append(carta);
      caixa.style.visibility = 'hidden';

      const tempo = { duration: DURACAO, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
      const anims = [
        carta.animate([
          { transform: 'perspective(1800px) rotateY(0deg) rotateX(0deg) scale(1)' },
          { transform: 'perspective(1800px) rotateY(-90deg) rotateX(4deg) scale(.88)', offset: .5 },
          { transform: 'perspective(1800px) rotateY(-180deg) rotateX(0deg) scale(1)' },
        ], tempo),
        // a frente escurece ao se afastar da luz; o verso clareia ao chegar
        frente.querySelector('.atua__sombra').animate([{ opacity: 0 }, { opacity: .8, offset: .5 }, { opacity: .8 }], tempo),
        verso.querySelector('.atua__sombra').animate([{ opacity: .8 }, { opacity: .8, offset: .5 }, { opacity: 0 }], tempo),
        verso.querySelector('.atua__reflexo').animate([
          { opacity: 0, transform: 'translateX(-60%)' },
          { opacity: 0, transform: 'translateX(-60%)', offset: .5 },
          { opacity: 1, offset: .75 },
          { opacity: 0, transform: 'translateX(60%)' },
        ], tempo),
      ];
      if (Math.abs(alturaDepois - alturaAntes) > 2) {
        anims.push(caixa.animate([{ height: `${alturaAntes}px` }, { height: `${alturaDepois}px` }], { duration: DURACAO, easing: 'cubic-bezier(.65,0,.35,1)' }));
      }
      await Promise.all(anims.map((a) => a.finished));
      caixa.style.visibility = '';
      carta.remove();
      caixa.getAnimations().forEach((a) => a.cancel());
    } finally {
      girando = false;
    }
  });
})();

// ---------- Cartão do "Sobre mim" desce como um elevador ----------
(() => {
  const lateral = document.querySelector('.sobre__lateral');
  const cartao = document.getElementById('cartao');
  const cabo = document.getElementById('cabo');
  if (!lateral || !cartao) return;
  const largo = matchMedia('(min-width: 901px)');
  let atual = 0, velocidade = 0, rodando = false;

  function alvo() {
    const topo = lateral.getBoundingClientRect().top;
    const limite = lateral.offsetHeight - cartao.offsetHeight;
    return Math.max(0, Math.min(limite, 110 - topo));
  }
  function passo() {
    const destino = alvo();
    if (menosMovimento) {
      atual = destino; velocidade = 0;
    } else {
      // mola: acelera, passa um pouquinho e assenta, como um elevador freando
      velocidade = velocidade * 0.72 + (destino - atual) * 0.05;
      atual += velocidade;
    }
    const inclina = Math.max(-1.5, Math.min(1.5, velocidade * 0.05));
    cartao.style.transform = `translateY(${atual.toFixed(2)}px) rotate(${inclina.toFixed(3)}deg)`;
    cabo.style.height = `${Math.max(0, atual)}px`;
    if (Math.abs(destino - atual) > 0.3 || Math.abs(velocidade) > 0.3) {
      requestAnimationFrame(passo);
    } else {
      rodando = false;
    }
  }
  function acordar() {
    if (!largo.matches) {
      cartao.style.transform = ''; cabo.style.height = '0px'; atual = 0; velocidade = 0;
      return;
    }
    if (!rodando) { rodando = true; requestAnimationFrame(passo); }
  }
  addEventListener('scroll', acordar, { passive: true });
  addEventListener('resize', acordar);
  acordar();
})();

// ---------- Linhas do tempo que avançam junto com a rolagem ----------
// Usada na trajetória (sempre vertical) e no "Como funciona"
// (horizontal no computador, vertical no celular).
function seguirLinha(lista, raioPonto, horizontalNoPc) {
  if (!lista || menosMovimento) return; // sem animação: linha cheia e tudo visível
  const itens = [...lista.children];
  lista.classList.add('segue');
  let pedido = 0;
  function atualizar() {
    pedido = 0;
    const r = lista.getBoundingClientRect();
    const ultimo = itens[itens.length - 1];
    if (horizontalNoPc && innerWidth > 900) {
      // linha horizontal: avança enquanto a fileira sobe pela tela
      lista.style.setProperty('--fim', `${lista.offsetWidth - (ultimo.offsetLeft + raioPonto)}px`);
      const p = Math.max(0, Math.min(1, (innerHeight * 0.9 - r.top) / (innerHeight * 0.45)));
      lista.style.setProperty('--progresso', p.toFixed(4));
      itens.forEach((li, i) => li.classList.toggle('passou', p >= i / (itens.length - 1) - 0.001));
      return;
    }
    const fimLinha = ultimo.offsetTop + raioPonto;
    lista.style.setProperty('--fim', `${lista.offsetHeight - fimLinha}px`);
    const referencia = innerHeight * 0.62; // a ponta da linha acompanha essa altura da tela
    const p = Math.max(0, Math.min(1, (referencia - (r.top + raioPonto)) / (fimLinha - raioPonto)));
    lista.style.setProperty('--progresso', p.toFixed(4));
    const ponta = r.top + raioPonto + p * (fimLinha - raioPonto);
    itens.forEach((li) => li.classList.toggle('passou', r.top + li.offsetTop + raioPonto <= ponta + 2));
  }
  addEventListener('scroll', () => { if (!pedido) pedido = requestAnimationFrame(atualizar); }, { passive: true });
  addEventListener('resize', atualizar);
  atualizar();
}
seguirLinha(document.querySelector('.trajetoria'), 10, false);
seguirLinha(document.querySelector('.etapas'), 20, true);

// ---------- Fundo Mágico: "Ver detalhes" troca o texto da direita ----------
(() => {
  const fm = document.querySelector('.fm');
  if (!fm) return;
  const resumo = fm.querySelector('.fm__resumo');
  const detalhes = fm.querySelector('.fm__detalhes');
  const botaoVer = fm.querySelector('.fm__ver');
  const botaoVoltar = fm.querySelector('.fm__voltar');
  const artigo = fm.closest('.projeto');
  const abas = [...fm.querySelectorAll('.fm__aba')];
  const paineis = abas.map((a) => document.getElementById(a.getAttribute('aria-controls')));

  function mostrar(face, focar) {
    const aberto = face === 'detalhes';
    fm.dataset.face = face;
    artigo.classList.toggle('fm-aberto', aberto);
    resumo.inert = aberto;
    detalhes.inert = !aberto;
    botaoVer.setAttribute('aria-expanded', String(aberto));
    if (focar) setTimeout(() => (aberto ? botaoVoltar : botaoVer).focus({ preventScroll: true }), menosMovimento ? 0 : 350);
  }

  function selecionar(aba, focar) {
    const n = abas.indexOf(aba);
    abas.forEach((a, i) => {
      const ativa = i === n;
      a.setAttribute('aria-selected', String(ativa));
      a.tabIndex = ativa ? 0 : -1;
      paineis[i].classList.toggle('ativo', ativa);
      paineis[i].inert = !ativa;
    });
    if (focar) aba.focus();
  }

  botaoVer.addEventListener('click', () => mostrar('detalhes', true));
  botaoVoltar.addEventListener('click', () => mostrar('resumo', true));
  abas.forEach((aba) => {
    aba.addEventListener('click', () => selecionar(aba));
    aba.addEventListener('keydown', (e) => {
      const n = abas.indexOf(aba);
      const alvo = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: abas.length - 1 }[e.key];
      if (alvo === undefined) return;
      e.preventDefault();
      selecionar(abas[(alvo + abas.length) % abas.length], true);
    });
  });
  fm.addEventListener('keydown', (e) => { if (e.key === 'Escape' && fm.dataset.face === 'detalhes') mostrar('resumo', true); });

  selecionar(abas[0]);
  mostrar('resumo');
})();

// ---------- Ferramentas: as peças das faixas voam até a lista completa e voltam ----------
(() => {
  const secao = document.getElementById('ferramentas');
  const botao = document.querySelector('.ferr-mais__botao');
  const area = document.getElementById('ferr-todas');
  if (!secao || !botao || !area) return;
  const cards = [...area.querySelectorAll('.ferr-todas__grade li')];
  const pecasFaixa = () => [...secao.querySelectorAll('.faixa__trilho li')];
  const nome = (el) => el.querySelector('strong').dataset.i18n || el.querySelector('strong').textContent.trim();
  const DURACAO = 750;
  let ocupado = false;

  // a cópia da peça mais visível na tela (as faixas têm cada ferramenta repetida)
  function maisVisivel(lista) {
    const meio = innerWidth / 2;
    let melhor = null, distancia = Infinity;
    lista.forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - meio) + (r.right < 0 || r.left > innerWidth ? 1e5 : 0);
      if (d < distancia) { distancia = d; melhor = el; }
    });
    return melhor;
  }
  function voador(origem, r) {
    const v = origem.cloneNode(true);
    v.removeAttribute('style'); v.removeAttribute('tabindex');
    v.className = 'voador';
    v.setAttribute('aria-hidden', 'true');
    Object.assign(v.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    document.body.appendChild(v);
    return v;
  }
  function voar(v, de, para, atraso) {
    return v.animate([
      { left: de.left + 'px', top: de.top + 'px', width: de.width + 'px', height: de.height + 'px' },
      { left: para.left + 'px', top: para.top + 'px', width: para.width + 'px', height: para.height + 'px' },
    ], { duration: DURACAO, delay: atraso, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }).finished;
  }
  // posição na página (não na tela): assim a peça acompanha a rolagem durante o voo
  const retangulo = (el) => { const r = el.getBoundingClientRect(); return { left: r.left + scrollX, top: r.top + scrollY, width: r.width, height: r.height }; };

  const caixa = secao.querySelector('.faixas');
  const alturaFaixas = () => { const h = caixa.style.height; caixa.style.height = ''; const a = caixa.scrollHeight; caixa.style.height = h; return a; };

  async function abrir() {
    // 1. congela as faixas e guarda onde cada ferramenta está
    secao.classList.add('ferr-parada');
    const pecas = cards.map((c) => maisVisivel(pecasFaixa().filter((p) => nome(p) === nome(c))));
    const origens = pecas.map((p) => p && retangulo(p));
    const voadores = cards.map((c, i) => pecas[i] && voador(pecas[i], origens[i]));
    secao.classList.add('ferr-escondidas');
    // 2. mede onde cada card vai ficar com a lista aberta
    const h = caixa.offsetHeight;
    secao.classList.add('ferr-aberta');
    area.classList.add('aberta', 'montando');
    botao.setAttribute('aria-expanded', 'true');
    area.inert = false;
    const destinos = cards.map(retangulo);
    // 3. a área das faixas recolhe suave enquanto cada peça voa para o seu canto
    caixa.animate([{ height: h + 'px' }, { height: '0px' }], { duration: DURACAO, easing: 'cubic-bezier(.65,0,.25,1)' });
    await Promise.all(voadores.map((v, i) => v && voar(v, origens[i], destinos[i], i * 22)));
    area.classList.remove('montando');
    voadores.forEach((v) => v && v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished.then(() => v.remove()));
  }

  async function fechar() {
    // 1. guarda onde cada card está
    const origens = cards.map(retangulo);
    const voadores = cards.map((c, i) => voador(c, origens[i]));
    // 2. tira a lista e mede onde cada peça fica na faixa
    area.classList.remove('aberta');
    secao.classList.remove('ferr-aberta');
    botao.setAttribute('aria-expanded', 'false');
    area.inert = true;
    const h = alturaFaixas();
    const destinos = cards.map((c) => {
      const p = maisVisivel(pecasFaixa().filter((x) => nome(x) === nome(c)));
      return p ? retangulo(p) : null;
    });
    // 3. a área das faixas abre suave e cada card volta para a faixa
    caixa.animate([{ height: '0px' }, { height: h + 'px' }], { duration: DURACAO, easing: 'cubic-bezier(.65,0,.25,1)' });
    await Promise.all(voadores.map((v, i) => destinos[i] ? voar(v, origens[i], destinos[i], i * 18) : v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished));
    secao.classList.remove('ferr-escondidas');
    voadores.forEach((v) => v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(() => v.remove()));
    // 4. voltam a andar
    setTimeout(() => secao.classList.remove('ferr-parada'), 220);
  }

  function semAnimacao(aberto) {
    secao.classList.toggle('ferr-aberta', aberto);
    area.classList.toggle('aberta', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
    area.inert = !aberto;
  }

  botao.addEventListener('click', async () => {
    if (ocupado) return;
    const vaiAbrir = botao.getAttribute('aria-expanded') !== 'true';
    if (menosMovimento || !('animate' in Element.prototype)) return semAnimacao(vaiAbrir);
    ocupado = true;
    try { await (vaiAbrir ? abrir() : fechar()); } finally { ocupado = false; }
  });
  semAnimacao(false);
})();

/* Fundo Mágico: o vídeo só roda enquanto aparece na tela */
(() => {
  const video = document.querySelector('.fm__video');
  if (!video) return;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let naTela = false;
  const atualizar = () => {
    if (naTela && !calmo.matches && !document.hidden) video.play().catch(() => {});
    else video.pause();
  };
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; atualizar(); }, { threshold: 0.25 }).observe(video);
  document.addEventListener('visibilitychange', atualizar);
  calmo.addEventListener('change', atualizar);
})();

/* Setinha do topo some assim que a página é rolada */
(() => {
  const marcar = () => document.documentElement.classList.toggle('rolou', scrollY > 30);
  addEventListener('scroll', marcar, { passive: true });
  marcar();
})();

/* Pausa as animações contínuas quando a parte delas não está na tela */
(() => {
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => e.target.classList.toggle('fora', !e.isIntersecting));
  }, { rootMargin: '100px 0px' });
  document.querySelectorAll('.ferramentas, .em-breve, .atua__paineis').forEach((el) => obs.observe(el));
})();
