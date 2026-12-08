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
  'Automation Engineer',
  'AI Solutions Engineer',
  'Full Stack AI Developer',
];
if (menosMovimento) {
  rotativo.textContent = 'Web Developer & Automation Engineer';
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

/* ---------- Natal: neve caindo devagar no fundo ---------- */
(() => {
  if (!raiz.classList.contains('natal')) return;
  const canvas = document.getElementById('neve');
  const botao = document.getElementById('neve-botao');
  const ctx = canvas.getContext('2d');
  // a escolha de desligar vale só até fechar a aba: em cada nova visita o Natal volta
  localStorage.removeItem('neve'); localStorage.removeItem('musica'); // escolhas antigas, que ficavam para sempre
  let ligada = !menosMovimento && sessionStorage.getItem('neve') !== 'off';
  let flocos = [], w = 0, h = 0, rodando = false, ultimo = 0;

  // menos flocos em telas pequenas e aparelhos fracos
  const quantos = () => Math.round(Math.min(90, (innerWidth * innerHeight) / (aparelhoFraco ? 38000 : 20000)));
  function novo(emQualquerAltura) {
    const r = Math.random() * 2.4 + 1;
    return {
      x: Math.random() * w, y: emQualquerAltura ? Math.random() * h : -8,
      r, v: 0.22 + r * 0.2, fase: Math.random() * Math.PI * 2,
      balanco: 0.25 + Math.random() * 0.55, alfa: 0.45 + Math.random() * 0.45,
    };
  }
  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = quantos();
    while (flocos.length < n) flocos.push(novo(true));
    flocos.length = n;
  }
  function quadro(t) {
    if (!rodando) return;
    const passo = Math.min(3, (t - (ultimo || t)) / 16.7);
    ultimo = t;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = raiz.dataset.theme === 'light' ? '#7F95C2' : '#FFFFFF';
    for (const f of flocos) {
      f.y += f.v * passo;
      f.fase += 0.012 * passo;
      f.x += Math.sin(f.fase) * f.balanco * 0.5 * passo;
      if (f.y > h + 6) Object.assign(f, novo(false));
      if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
      ctx.globalAlpha = f.alfa;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(quadro);
  }
  function iniciar() {
    if (rodando || !ligada || document.hidden) return;
    rodando = true; ultimo = 0;
    requestAnimationFrame(quadro);
  }
  function parar() { rodando = false; }

  function rotular() {
    const en = idioma === 'en';
    const txt = ligada ? (en ? 'Turn off snow and decorations' : 'Desligar neve e enfeites') : (en ? 'Turn on snow and decorations' : 'Ligar neve e enfeites');
    botao.setAttribute('aria-pressed', String(ligada));
    botao.setAttribute('aria-label', txt);
    botao.title = txt;
  }
  function atualizar() {
    raiz.classList.toggle('neve-ligada', ligada);
    rotular();
    if (ligada) { medir(); iniciar(); } else { parar(); ctx.clearRect(0, 0, w, h); }
  }

  botao.addEventListener('click', () => {
    seguradaPelaMusica = false;
    ligada = !ligada;
    sessionStorage.setItem('neve', ligada ? 'on' : 'off');
    atualizar();
  });
  // enquanto a música espera o primeiro clique, neve e enfeites esperam junto;
  // no clique, o clima de Natal inteiro chega de uma vez
  let seguradaPelaMusica = false;
  document.addEventListener('natal:esperar', () => {
    if (!ligada) return;
    seguradaPelaMusica = true; ligada = false; atualizar();
  });
  document.addEventListener('natal:chegar', () => {
    if (!seguradaPelaMusica) return;
    seguradaPelaMusica = false; ligada = true; atualizar();
  });
  botoesIdioma.forEach((b) => b.addEventListener('click', () => setTimeout(rotular)));
  document.addEventListener('visibilitychange', () => (document.hidden ? parar() : iniciar()));
  let pedidoMedida = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(pedidoMedida);
    pedidoMedida = requestAnimationFrame(() => { if (ligada) medir(); });
  });
  atualizar();
})();

/* ---------- Natal: gorro no K, meias no M, pisca-piscas nos cards e bolas penduradas ---------- */
(() => {
  if (!raiz.classList.contains('natal')) return;
  const NS = 'http://www.w3.org/2000/svg';

  // 1) Gorro em cima do "K" de Kauan e meias penduradas no "M" de Moacir
  const regua = document.createElement('canvas').getContext('2d');
  // caixa da letra e altura do topo do desenho (sem o vão acima da letra)
  function medir(texto, i, base) {
    const r = document.createRange();
    r.setStart(texto, i); r.setEnd(texto, i + 1);
    const letra = r.getBoundingClientRect();
    const caixa = base.getBoundingClientRect();
    const est = getComputedStyle(base);
    regua.font = `${est.fontWeight} ${parseFloat(est.fontSize)}px ${est.fontFamily}`;
    const m = regua.measureText(texto.data[i]);
    const folga = m.fontBoundingBoxAscent ? m.fontBoundingBoxAscent - m.actualBoundingBoxAscent : letra.height * 0.2;
    return { x: letra.left - caixa.left, w: letra.width, topo: letra.top - caixa.top + folga };
  }
  function enfeitarLetra(linha, montar, posicionar) {
    const texto = linha && linha.firstChild;
    if (!texto || texto.nodeType !== 3) return;
    linha.style.position = 'relative';
    const els = montar(linha);
    const lista = [].concat(els);
    const atualizar = () => {
      if (!lista[0].offsetWidth) return; // escondido pelo botão da neve
      const l = medir(texto, 0, linha); if (l.w) posicionar(els, l);
    };
    atualizar();
    if (document.fonts) document.fonts.ready.then(atualizar);
    // observa também os enfeites: quando voltam a aparecer, recalcula a posição
    const ro = new ResizeObserver(atualizar);
    ro.observe(linha); lista.forEach((el) => ro.observe(el));
  }
  const [linha1, linha2] = document.querySelectorAll('.hero__nome .linha');

  enfeitarLetra(linha1, (linha) => {
    const gorro = document.createElement('span');
    gorro.className = 'gorro-nome';
    gorro.setAttribute('aria-hidden', 'true');
    gorro.innerHTML = `
      <svg viewBox="0 0 240 160">
        <defs>
          <linearGradient id="gn-pano" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#F0484B"/><stop offset=".55" stop-color="#C92A34"/><stop offset="1" stop-color="#8E1622"/>
          </linearGradient>
          <linearGradient id="gn-ponta" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#D8333B"/><stop offset="1" stop-color="#A61E2A"/>
          </linearGradient>
          <radialGradient id="gn-pelo" cx=".35" cy=".3" r=".9">
            <stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#EEF1F7"/><stop offset="1" stop-color="#C9D0DE"/>
          </radialGradient>
        </defs>
        <g class="gorro-nome__ponta">
          <path fill="url(#gn-ponta)" d="M96 44C130 26 176 28 206 60c5 6 6 12 3 16-20-16-48-20-80-12z"/>
          <circle cx="210" cy="76" r="16" fill="url(#gn-pelo)"/>
          <circle cx="204" cy="70" r="5" fill="#fff"/>
        </g>
        <path fill="url(#gn-pano)" d="M18 124C30 82 58 48 100 40l30 6c12 26 20 52 24 78z"/>
        <path fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round" d="M44 106c8-24 24-44 48-56"/>
        <g fill="url(#gn-pelo)">
          <rect x="8" y="112" width="156" height="32" rx="16"/>
          <circle cx="22" cy="116" r="9"/><circle cx="48" cy="113" r="9"/><circle cx="76" cy="112" r="9"/>
          <circle cx="104" cy="112" r="9"/><circle cx="130" cy="113" r="9"/><circle cx="152" cy="116" r="9"/>
        </g>
      </svg>`;
    linha.append(gorro);
    return gorro;
  }, (gorro, l) => {
    // centro da aba sobre o centro do "K", com a aba encostando no topo da letra
    const larg = gorro.offsetWidth;
    const alt = larg * (160 / 240);
    gorro.style.left = `${l.x + l.w * 0.42 - larg * (86 / 240)}px`;
    gorro.style.top = `${l.topo - alt * (124 / 160)}px`;
  });

  enfeitarLetra(linha2, (linha) => {
    const cores = [['#E0353F', '#9C1824', '#2E9E5B'], ['#2E9E5B', '#1D6B3C', '#E0353F']];
    return cores.map(([a, b, detalhe], i) => {
      const meia = document.createElement('span');
      meia.className = `meia meia--${i ? 'dir' : 'esq'}`;
      meia.setAttribute('aria-hidden', 'true');
      meia.innerHTML = `
        <svg viewBox="0 0 60 100">
          <defs><linearGradient id="meia-${i}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
          </linearGradient></defs>
          <path d="M30 1v12" stroke="#E9D7A6" stroke-width="2.5" stroke-linecap="round"/>
          <path fill="url(#meia-${i})" d="M14 24h32v40c0 6 4 9 10 11 9 3 9 21-6 21H32c-12 0-18-8-18-18z"/>
          <rect x="14" y="40" width="32" height="5" fill="#fff" opacity=".85"/>
          <rect x="14" y="52" width="32" height="5" fill="#fff" opacity=".85"/>
          <path fill="${detalhe}" d="M50 75c8 2 10 9 9 13-3 6-8 8-12 8 4-6 5-14 3-21z"/>
          <path fill="${detalhe}" d="M14 82c2 8 9 14 18 14h3c-8-3-12-9-12-16z" opacity=".9"/>
          <rect x="10" y="11" width="40" height="17" rx="7" fill="#F4F6FB"/>
          <circle cx="18" cy="15" r="2.4" fill="#fff"/>
        </svg>`;
      linha.append(meia);
      return meia;
    });
  }, (meias, l) => {
    // uma em cada ponta de cima do "M", com o pé virado para fora
    meias.forEach((meia, i) => {
      const larg = meia.offsetWidth;
      const x = i ? l.x + l.w * 0.93 : l.x + l.w * 0.08;
      meia.style.left = `${x - larg * 0.5}px`;
      meia.style.top = `${l.topo - larg * (100 / 60) * 0.01}px`;
    });
  });

  // 2) Pisca-pisca na borda de cima dos cards
  const CORES = ['#FF4D4F', '#FFC53D', '#52D16C', '#4DA3FF', '#FF6FD8'];
  const ESPACO = 44;
  function montarPisca(card) {
    const fio = document.createElement('div');
    fio.className = 'pisca';
    fio.setAttribute('aria-hidden', 'true');
    card.append(fio);
    function desenhar() {
      const w = fio.clientWidth;
      if (!w) return;
      const n = Math.max(3, Math.round(w / ESPACO));
      const p = w / n;
      let d = 'M0 3';
      for (let i = 0; i < n; i++) d += ` Q${(i + 0.5) * p} 17 ${(i + 1) * p} 3`;
      // três grupos que piscam em tempos diferentes: só três camadas animadas por card
      const grupos = [0, 1, 2].map((g) => `<div class="pisca__grupo pisca__grupo--${g}">`);
      for (let i = 0; i < n; i++) {
        const cor = CORES[i % CORES.length];
        grupos[i % 3] += `<i style="left:${((i + 0.5) * p).toFixed(1)}px;--c:${cor}"></i>`;
      }
      fio.innerHTML = `<svg class="pisca__fio" viewBox="0 0 ${w} 20" preserveAspectRatio="none"><path d="${d}"/></svg>${grupos.map((g) => g + '</div>').join('')}`;
    }
    desenhar();
    let ultimoW = 0;
    new ResizeObserver(() => { if (Math.abs(fio.clientWidth - ultimoW) > 4) { ultimoW = fio.clientWidth; desenhar(); } }).observe(fio);
  }
  document.querySelectorAll('#cartao, .atua__paineis, .projeto__imagem, .em-breve').forEach(montarPisca);

  // 3) Bolas de Natal penduradas no topo, balançando
  const hero = document.querySelector('.hero');
  if (hero) {
    // onde: 'pc' só no computador, 'cel' só no celular
    const BOLAS = [
      { x: 35, fio: 70, cor: '#E5484D', tam: 34, onde: 'pc' },
      { x: 41, fio: 130, cor: '#F2B705', tam: 28, onde: 'pc' },
      { x: 47.5, fio: 150, cor: '#2EA05A', tam: 30, onde: 'pc' },
      { x: 53, fio: 100, cor: '#4DA3FF', tam: 24, onde: 'pc' },
      { x: 94, fio: 38, cor: '#B565F7', tam: 30, onde: 'pc' },
      { x: 98, fio: 90, cor: '#E5484D', tam: 26, onde: 'pc' },
      { x: 79, fio: 72, cor: '#2EA05A', tam: 24, onde: 'cel' },
      { x: 87, fio: 118, cor: '#F2B705', tam: 20, onde: 'cel' },
      { x: 94, fio: 52, cor: '#E5484D', tam: 22, onde: 'cel' },
    ];
    const caixa = document.createElement('div');
    caixa.className = 'enfeites';
    caixa.setAttribute('aria-hidden', 'true');
    caixa.innerHTML = BOLAS.map((b, i) => `
      <div class="enfeite enfeite--${b.onde}" style="--i:${i % 6};left:${b.x}%;--fio:${b.fio}px;--tam:${b.tam}px;--cor:${b.cor};--dur:${(3.2 + (i % 3) * 0.7).toFixed(1)}s;--atraso:-${(i * 0.9).toFixed(1)}s">
        <span class="enfeite__fio"></span><span class="enfeite__tampa"></span><span class="enfeite__bola"></span>
      </div>`).join('');
    hero.append(caixa);
    // passar o mouse dá um empurrãozinho na bola
    caixa.querySelectorAll('.enfeite').forEach((e) => {
      e.addEventListener('mouseenter', () => {
        e.classList.remove('empurrao'); void e.offsetWidth; e.classList.add('empurrao');
      });
      e.addEventListener('animationend', (ev) => { if (ev.animationName === 'empurrao') e.classList.remove('empurrao'); });
    });
  }

  // pisca-piscas e bolas param quando não aparecem na tela
  const obs = new IntersectionObserver((ents) => ents.forEach((en) => en.target.classList.toggle('parado', !en.isIntersecting)));
  document.querySelectorAll('.pisca, .enfeites').forEach((el) => obs.observe(el));
})();

/* ---------- Natal: música instrumental (Jingle Bells, domínio público) ----------
   Tocada pelo próprio navegador, sem arquivo de áudio. Arranjo em loop (~2min30):
   introdução com celesta e guizos → estrofe → refrão duas vezes com segunda voz e
   glockenspiel → refrão um tom acima → final, e volta ao começo.
   Instrumentos: celesta (melodia), glockenspiel, cordas de fundo, contrabaixo,
   pizzicato, guizos de trenó e bateria de vassourinha, tudo numa sala com eco natural.
   Tenta começar sozinha ao abrir o site. Quando o navegador bloqueia som automático,
   começa no primeiro toque, clique ou tecla da pessoa na página. */
(() => {
  if (!raiz.classList.contains('natal')) return;
  const botao = document.getElementById('musica-botao');
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!botao) return;
  if (!Ctx) { botao.hidden = true; return; }

  // ----- partitura -----
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = (nome, tom = 0) => {
    const m = /^([A-G])(#?)(\d)$/.exec(nome);
    const midi = 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] ? 1 : 0) + tom;
    return 440 * 2 ** ((midi - 69) / 12);
  };
  const ESCALA = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  // a nota uma terça abaixo, dentro de dó maior (segunda voz do refrão)
  const terca = (nome) => {
    const i = ESCALA.indexOf(nome[0]); const o = +nome.slice(-1);
    return ESCALA[(i + 5) % 7] + (i < 2 ? o - 1 : o);
  };

  const EV = []; // { b: batida, tipo, f: frequência ou lista, d: duração em batidas, v: volume }
  const add = (b, tipo, f, d, v = 1) => EV.push({ b, tipo, f, d, v });

  function melodia(inicio, notas, tom, { segunda = false, glock = false, v = 1 } = {}) {
    let b = inicio;
    notas.forEach(([n, d]) => {
      add(b, 'celesta', freq(n, tom), d, v);
      if (segunda) add(b, 'celesta2', freq(terca(n), tom), d, v * 0.55);
      if (glock) add(b, 'glock', freq(n, tom + 12), d, v * 0.5);
      b += d;
    });
  }

  const ACORDE = {
    C: { baixo: ['C3', 'G2'], pad: ['C4', 'E4', 'G4'], pizz: ['E4', 'G4', 'C5'] },
    Am: { baixo: ['A2', 'E3'], pad: ['A3', 'C4', 'E4'], pizz: ['C4', 'E4', 'A4'] },
    F: { baixo: ['F2', 'C3'], pad: ['A3', 'C4', 'F4'], pizz: ['F4', 'A4', 'C5'] },
    G: { baixo: ['G2', 'D3'], pad: ['B3', 'D4', 'G4'], pizz: ['D4', 'G4', 'B4'] },
    G7: { baixo: ['G2', 'D3'], pad: ['B3', 'F4', 'G4'], pizz: ['D4', 'F4', 'B4'] },
    D7: { baixo: ['D3', 'A2'], pad: ['C4', 'F#4', 'A4'], pizz: ['F#4', 'A4', 'C5'] },
  };
  // estilo: quanto mais para o fim, mais cheio
  function acompanhar(compasso, acordes, tom, estilo) {
    acordes.forEach((nome, i) => {
      const a = ACORDE[nome]; const b = (compasso + i) * 4;
      const proximo = acordes[i + 1];
      add(b, 'pad', a.pad.map((n) => freq(n, tom)), 4, estilo === 'intro' ? 0.6 : 1);
      if (estilo !== 'intro') {
        add(b, 'baixo', freq(a.baixo[0], tom), 1.6);
        add(b + 2, 'baixo', freq(a.baixo[1], tom), 1.2);
        // nota de passagem levando ao próximo acorde
        if (proximo && proximo !== nome) add(b + 3.5, 'baixo', freq(a.baixo[1], tom) * 2 ** (-2 / 12), 0.5, 0.7);
        add(b + 1, 'pizz', a.pizz.map((n) => freq(n, tom)), 0.5, estilo === 'refrao' ? 1 : 0.7);
        add(b + 3, 'pizz', a.pizz.map((n) => freq(n, tom)), 0.5, estilo === 'refrao' ? 1 : 0.7);
        add(b + 1, 'caixa', 0, 0, estilo === 'refrao' ? 1 : 0.7);
        add(b + 3, 'caixa', 0, 0, estilo === 'refrao' ? 1 : 0.7);
        add(b, 'bumbo', 0, 0, 1);
        if (estilo === 'refrao') add(b + 2, 'bumbo', 0, 0, 0.8);
      }
      for (let k = 0; k < 8; k++) add(b + k / 2, 'guizo', 0, 0, (k % 2 ? 0.55 : 1) * (estilo === 'intro' ? 0.7 : 1));
    });
  }

  const ESTROFE = [
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['G4', 3], ['G4', .5], ['G4', .5],
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 4],
    ['A4', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['B4', 4],
    ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['E5', 4],
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['G4', 4],
    ['G4', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 3], ['A4', 1],
    ['A4', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['G5', 1], ['G5', 1], ['G5', 1], ['G5', 1],
    ['A5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 2], ['G4', 2],
  ];
  const SINOS = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 4]];
  const DIVERSAO = [['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2]];
  const FIM = [['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4]];
  const REFRAO = [...SINOS, ...DIVERSAO, ...SINOS, ...FIM];
  const ACORDES_ESTROFE = ['C', 'C', 'C', 'F', 'F', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'F', 'G', 'G', 'G7'];
  const ACORDES_REFRAO = ['C', 'C', 'C', 'C', 'F', 'C', 'D7', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C'];

  // 1) introdução: celesta em arpejos sobre C – Am – F – G
  const ARPEJOS = { C: ['C5', 'E5', 'G5', 'C6'], Am: ['A4', 'C5', 'E5', 'A5'], F: ['F4', 'A4', 'C5', 'F5'], G: ['G4', 'B4', 'D5', 'G5'] };
  ['C', 'Am', 'F', 'G'].forEach((nome, c) => {
    const notas = ARPEJOS[nome];
    for (let k = 0; k < 8; k++) add(c * 4 + k / 2, 'celesta', freq(notas[[0, 1, 2, 3, 2, 1, 2, 3][k]]), 0.5, 0.55);
  });
  acompanhar(0, ['C', 'Am', 'F', 'G'], 0, 'intro');
  add(15, 'caixa', 0, 0, 0.6); add(15.5, 'caixa', 0, 0, 0.8);
  // 2) estrofe
  melodia(16, ESTROFE, 0);
  acompanhar(4, ACORDES_ESTROFE, 0, 'estrofe');
  // 3) refrão duas vezes: a segunda com segunda voz e glockenspiel
  melodia(80, REFRAO, 0, { glock: true });
  acompanhar(20, ACORDES_REFRAO, 0, 'refrao');
  melodia(144, REFRAO, 0, { segunda: true, glock: true });
  acompanhar(36, ACORDES_REFRAO, 0, 'refrao');
  // 4) refrão um tom acima, com tudo
  add(206, 'bumbo', 0, 0, 0.8); add(207, 'caixa', 0, 0, 0.9); add(207.5, 'caixa', 0, 0, 1);
  melodia(208, REFRAO, 2, { segunda: true, glock: true, v: 1.05 });
  acompanhar(52, ACORDES_REFRAO, 2, 'refrao');
  // 5) final: "jingle all the way" devagar e um acorde que soa até sumir
  melodia(272, [['F5', 1], ['F5', 1], ['G5', 1], ['G5', 1], ['C6', 4]], 2, { segunda: true, glock: true });
  acompanhar(68, ['G7', 'C'], 2, 'estrofe');
  for (let k = 0; k < 6; k++) add(280 + k / 3, 'glock', freq(['C5', 'E5', 'G5', 'C6', 'E6', 'G6'][k], 2), 2, 0.5);
  const VOLTA = 70 * 4 + 4; // 70 compassos + 1 de respiro antes de recomeçar
  EV.sort((a, b) => a.b - b.b);

  const BATIDA = 60 / 138;
  const BALANCO = 0.06; // colcheias levemente "suingadas"

  // ----- som -----
  // Para não travar, a música não é sintetizada ao vivo: cada trecho de 16 batidas
  // (~7s) é "gravado" antes num contexto de áudio offline, fora da tela, e depois
  // só reproduzido. O próximo trecho é gravado enquanto o atual toca.
  let ctx, mestre, ruido, impulso, tocando = false, relogio = 0;
  let inicio = null, proximo = 0, gravando = false;
  let ac, faixas; // contexto e faixas do trecho sendo gravado
  let quer = sessionStorage.getItem('musica') !== 'off';

  // onde cada trecho começa (em batidas): o primeiro é curtinho para a música começar
  // quase na hora; os outros têm 16 batidas
  const INICIOS = [0];
  for (let b = 4; b < VOLTA; b += 16) INICIOS.push(b);
  const TRECHOS = INICIOS.length;
  const CAUDA = 3;   // segundos extras para o som e o eco terminarem
  // batida (desde o começo) em que o trecho n começa, contando as voltas
  const batidaDo = (n) => Math.floor(n / TRECHOS) * VOLTA + INICIOS[n % TRECHOS];
  let primeiro = null; // o primeiro trecho, já gravado antes do clique

  // buffer que serve tanto para o contexto ao vivo quanto para os de gravação
  const novoBuffer = (canais, tamanho, taxa) => {
    try { return new AudioBuffer({ numberOfChannels: canais, length: tamanho, sampleRate: taxa }); }
    catch (e) { return ctx.createBuffer(canais, tamanho, taxa); }
  };

  function montar() {
    ctx = new Ctx();
    mestre = ctx.createGain(); mestre.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    mestre.connect(comp).connect(ctx.destination);
    const taxa = ctx.sampleRate;
    // eco de sala: ruído que vai sumindo, em estéreo
    impulso = novoBuffer(2, Math.floor(taxa * 2.6), taxa);
    for (let c = 0; c < 2; c++) {
      const d = impulso.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    ruido = novoBuffer(1, taxa, taxa);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // grava o começo da música já ao abrir a página (gravar não precisa de clique),
    // assim o som sai no instante do clique
    primeiro = gravar(0);
  }

  // grava o trecho k (0 a TRECHOS-1) e devolve o áudio pronto
  function gravar(k) {
    const b0 = INICIOS[k], b1 = INICIOS[k + 1] ?? VOLTA;
    const taxa = ctx.sampleRate;
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    ac = new Off(2, Math.ceil(((b1 - b0) * BATIDA + CAUDA) * taxa), taxa);
    const reverb = ac.createConvolver(); reverb.buffer = impulso;
    const molhado = ac.createGain(); molhado.gain.value = 0.55;
    reverb.connect(molhado).connect(ac.destination);
    // cada instrumento tem sua faixa: posição no estéreo e quanto vai para a sala
    const faixa = (pan, envio) => {
      const g = ac.createGain();
      const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
      if (p) { p.pan.value = pan; g.connect(p); } const saida = p || g;
      saida.connect(ac.destination);
      const e = ac.createGain(); e.gain.value = envio; saida.connect(e).connect(reverb);
      return g;
    };
    faixas = {
      celesta: faixa(0.05, 0.35), celesta2: faixa(-0.3, 0.4), glock: faixa(0.35, 0.45),
      pad: faixa(0, 0.5), baixo: faixa(0, 0.06), pizz: faixa(-0.2, 0.25),
      guizo: faixa(0.4, 0.2), bateria: faixa(0, 0.12),
    };
    EV.forEach((e) => {
      if (e.b < b0 || e.b >= b1) return;
      const fora = e.b % 1 === 0.5 ? BALANCO : 0; // contratempo levemente atrasado
      tocarEvento(e, (e.b - b0 + fora) * BATIDA);
    });
    const pronto = ac.startRendering();
    ac = null; faixas = null;
    return pronto;
  }

  const env = (g, t, pico, ataque, fim) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + fim);
  };
  const osc = (tipo, f, t, fim, destino) => {
    const o = ac.createOscillator(); o.type = tipo; o.frequency.value = f;
    o.connect(destino); o.start(t); o.stop(t + fim + 0.05); return o;
  };

  // celesta: FM com brilho no ataque que vai amaciando
  function celesta(t, f, d, v, destino) {
    const fim = Math.max(1.1, d * BATIDA * 1.6);
    const g = ac.createGain(); env(g, t, 0.2 * v, 0.004, fim); g.connect(destino);
    const portadora = osc('sine', f, t, fim, g);
    const mod = ac.createGain();
    mod.gain.setValueAtTime(f * 1.4, t); mod.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.35);
    mod.connect(portadora.frequency);
    osc('sine', f * 3, t, fim, mod);
    const brilho = ac.createGain(); env(brilho, t, 0.05 * v, 0.002, 0.25); brilho.connect(destino);
    osc('sine', f * 4, t, 0.25, brilho);
  }
  function glock(t, f, v) {
    const g = ac.createGain(); env(g, t, 0.12 * v, 0.002, 1.3); g.connect(faixas.glock);
    osc('sine', f, t, 1.3, g);
    const p = ac.createGain(); env(p, t, 0.035 * v, 0.002, 0.4); p.connect(faixas.glock);
    osc('sine', f * 2.76, t, 0.4, p);
  }
  // cordas de fundo: serras levemente desafinadas, filtradas, entrando devagar
  function pad(t, notas, d, v) {
    const dur = d * BATIDA;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.022 * v, t + 0.35);
    g.gain.setValueAtTime(0.022 * v, t + dur - 0.05);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 1300; filtro.Q.value = 0.4;
    filtro.connect(g).connect(faixas.pad);
    notas.forEach((f) => [-7, 7].forEach((c) => { osc('sawtooth', f, t, dur + 0.4, filtro).detune.value = c; }));
  }
  // contrabaixo dedilhado
  function baixo(t, f, d, v) {
    const fim = d * BATIDA * 0.95;
    const g = ac.createGain(); env(g, t, 0.36 * v, 0.008, fim);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(1100, t); filtro.frequency.exponentialRampToValueAtTime(380, t + 0.25);
    filtro.connect(g).connect(faixas.baixo);
    osc('triangle', f, t, fim, filtro); osc('sine', f / 2, t, fim, filtro);
  }
  function pizz(t, notas, v) {
    const g = ac.createGain(); env(g, t, 0.05 * v, 0.004, 0.22);
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 2600;
    filtro.connect(g).connect(faixas.pizz);
    notas.forEach((f) => osc('triangle', f, t, 0.22, filtro));
  }
  function barulho(t, dur, filtros, pico, decai, destino) {
    const s = ac.createBufferSource(); s.buffer = ruido;
    let no = s;
    filtros.forEach(([tipo, f, q]) => { const b = ac.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; no.connect(b); no = b; });
    const g = ac.createGain(); env(g, t, pico, 0.002, decai);
    no.connect(g).connect(destino);
    s.start(t, Math.random() * 0.8); s.stop(t + dur);
  }
  // guizos de trenó: três batidinhas metálicas quase juntas
  function guizo(t, v) {
    for (let k = 0; k < 3; k++) barulho(t + k * 0.011, 0.1, [['highpass', 6500, 0.7], ['bandpass', 9800, 1.4]], 0.09 * v * (1 - k * 0.25), 0.07, faixas.guizo);
  }
  function bumbo(t, v) {
    const g = ac.createGain(); env(g, t, 0.5 * v, 0.003, 0.32); g.connect(faixas.bateria);
    const o = osc('sine', 120, t, 0.32, g);
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  }
  // caixa com vassourinha
  function caixa(t, v) {
    barulho(t, 0.2, [['bandpass', 2200, 0.6]], 0.11 * v, 0.17, faixas.bateria);
  }

  function tocarEvento(e, t) {
    switch (e.tipo) {
      case 'celesta': return celesta(t, e.f, e.d, e.v, faixas.celesta);
      case 'celesta2': return celesta(t, e.f, e.d, e.v, faixas.celesta2);
      case 'glock': return glock(t, e.f, e.v);
      case 'pad': return pad(t, e.f, e.d, e.v);
      case 'baixo': return baixo(t, e.f, e.d, e.v);
      case 'pizz': return pizz(t, e.f, e.v);
      case 'guizo': return guizo(t, e.v);
      case 'bumbo': return bumbo(t, e.v);
      case 'caixa': return caixa(t, e.v);
    }
  }

  // mantém o próximo trecho gravado e na fila, um pouco antes da hora de tocar
  function agendar() {
    if (gravando) return;
    if (inicio !== null && inicio + batidaDo(proximo) * BATIDA - ctx.currentTime > 5) return;
    gravando = true;
    const n = proximo;
    const pedido = n === 0 && primeiro ? primeiro : gravar(n % TRECHOS);
    if (n === 0) primeiro = null;
    pedido.then((audio) => {
      gravando = false;
      if (inicio === null) inicio = ctx.currentTime + 0.05; // primeiro trecho: começa já
      const t = inicio + batidaDo(n) * BATIDA;
      const agora = ctx.currentTime;
      const fonte = ctx.createBufferSource();
      fonte.buffer = audio;
      fonte.connect(mestre);
      if (t >= agora) fonte.start(t);
      else if (agora - t < audio.duration) fonte.start(agora, agora - t);
      proximo = n + 1;
    }, () => { gravando = false; });
  }

  function rotular() {
    const en = idioma === 'en';
    const txt = tocando ? (en ? 'Pause Christmas music' : 'Pausar música de Natal') : (en ? 'Play Christmas music' : 'Tocar música de Natal');
    botao.setAttribute('aria-pressed', String(tocando));
    botao.setAttribute('aria-label', txt);
    botao.title = txt;
    const toque = matchMedia('(hover: none)').matches;
    botao.dataset.aviso = en
      ? `${toque ? 'Tap' : 'Click'} anywhere to bring in Christmas`
      : `${toque ? 'Toque' : 'Clique'} em qualquer lugar para ativar o clima de Natal`;
    if (aviso) aviso.textContent = botao.dataset.aviso;
  }
  // aviso no botão enquanto o navegador segura o som
  // (fica fora do menu porque o menu corta o que passa da borda)
  const aviso = document.createElement('div');
  aviso.className = 'musica-aviso';
  aviso.setAttribute('aria-hidden', 'true');
  function posicionarAviso() {
    const r = botao.getBoundingClientRect();
    aviso.style.top = `${r.bottom + 14}px`;
    const meio = aviso.offsetWidth / 2 + 8;
    aviso.style.left = `${Math.min(Math.max(r.left + r.width / 2, meio), innerWidth - meio)}px`;
  }
  let tempoAviso = 0;
  function esperar(sim) {
    clearTimeout(tempoAviso);
    botao.toggleAttribute('data-espera', sim);
    if (sim) {
      aviso.textContent = botao.dataset.aviso;
      aviso.classList.remove('some');
      document.body.append(aviso);
      posicionarAviso();
      addEventListener('resize', posicionarAviso);
    } else if (aviso.isConnected) {
      // some com um fade curtinho
      aviso.classList.add('some');
      removeEventListener('resize', posicionarAviso);
      tempoAviso = setTimeout(() => aviso.remove(), 400);
    }
  }
  // aviso no começo: aparece ao abrir e some sozinho depois de alguns segundos
  // (a música continua esperando o primeiro clique ou toque mesmo depois que ele some)
  function avisar() {
    esperar(true);
    tempoAviso = setTimeout(() => esperar(false), 7000);
  }

  // pede para o navegador liberar o som. Quando ele bloqueia, essa promessa pode
  // ficar esperando para sempre, então não espera mais que meio segundo
  async function liberar() {
    if (!ctx) montar();
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: toca mesmo no modo silencioso
    const pedido = ctx.resume().catch(() => {});
    if (ctx.state !== 'running') await Promise.race([pedido, new Promise((r) => setTimeout(r, 500))]);
    return ctx.state === 'running';
  }
  async function tocar() {
    if (!(await liberar()) || document.hidden) return false;
    // depois de uma pausa, continua de onde parou (o relógio do som fica congelado na pausa)
    if (!relogio) { relogio = setInterval(agendar, 250); agendar(); }
    mestre.gain.cancelScheduledValues(ctx.currentTime);
    mestre.gain.setTargetAtTime(0.5, ctx.currentTime, 0.06);
    tocando = true; rotular(); esperar(false);
    return true;
  }
  function pausar() {
    tocando = false; rotular(); esperar(false);
    if (!ctx) return;
    mestre.gain.cancelScheduledValues(ctx.currentTime);
    mestre.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => {
      if (tocando) return;
      clearInterval(relogio); relogio = 0;
      ctx.suspend();
    }, 500);
  }

  botao.addEventListener('click', () => {
    quer = !tocando;
    sessionStorage.setItem('musica', quer ? 'on' : 'off');
    if (quer) { chegar(); tocar(); } else pausar();
  });

  // começa sozinha; se o navegador barrar, começa no primeiro clique, toque ou tecla
  // (pointerup/touchend contam como toque no celular; pointerdown, como clique no PC)
  const GESTOS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  function aoInteragir(e) {
    if (botao.contains(e.target)) return; // o próprio botão já cuida disso
    if (!quer || tocando) { esperar(false); chegar(); return soltar(); }
    chegar(); // o clima de Natal aparece no mesmo clique que libera a música
    tocar().then((ok) => { if (ok) soltar(); });
  }
  function soltar() { GESTOS.forEach((ev) => document.removeEventListener(ev, aoInteragir, true)); }
  const chegar = () => document.dispatchEvent(new Event('natal:chegar'));
  if (quer) {
    // quase sempre o navegador bloqueia o som antes do primeiro clique: já começa
    // segurando neve e enfeites, para não piscarem na tela e sumirem em seguida
    const politica = navigator.getAutoplayPolicy ? navigator.getAutoplayPolicy('audiocontext') : '';
    const ativo = navigator.userActivation ? navigator.userActivation.hasBeenActive : false;
    if (politica !== 'allowed' && !ativo) document.dispatchEvent(new Event('natal:esperar'));
    // escuta os gestos desde já, para não perder um toque rápido logo ao abrir
    GESTOS.forEach((ev) => document.addEventListener(ev, aoInteragir, true));
    tocar().then((ok) => {
      if (ok) { soltar(); chegar(); return; }
      if (tocando) return;
      // o aviso só aparece depois da entrada do nome, para não disputar atenção
      if (raiz.classList.contains('entrando') || raiz.classList.contains('nome-voando')) {
        document.addEventListener('entrada:fim', () => { if (!tocando) avisar(); }, { once: true });
      } else avisar();
    });
  }

  botoesIdioma.forEach((b) => b.addEventListener('click', () => setTimeout(rotular)));
  // aba escondida: silencia e volta quando a pessoa retorna
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !tocando) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
  rotular();
})();

/* ---------- Entrada: nome digitado no centro que voa para o lugar ----------
   1. o cursor pisca no meio da tela e "Kauan Moacir" é digitado numa linha só;
   2. cada palavra desliza até o seu lugar no topo, "Moacir" descendo para baixo
      de "Kauan", enquanto o resto do site aparece;
   3. no fim, o nome de verdade assume e as cópias somem sem nenhum salto.
   Um clique ou tecla pula direto para o voo. Uma vez por visita (ver <head>). */
(() => {
  if (!raiz.classList.contains('entrando')) return;
  const nome = document.getElementById('nome');
  const reais = nome ? [...nome.querySelectorAll('.linha')] : [];
  // recarregou no meio da página: não faz sentido voar para um lugar fora da tela
  if (reais.length < 2 || scrollY > 40) { raiz.classList.remove('entrando'); return; }
  const textos = reais.map((l) => l.firstChild.textContent.trim());

  const palco = document.createElement('div');
  palco.className = 'entrada';
  palco.setAttribute('aria-hidden', 'true');
  const cursor = document.createElement('span');
  cursor.className = 'entrada__cursor';
  // cada palavra é um elemento solto no palco, com a mesma letra do nome de verdade
  const palavras = textos.map((txt, i) => {
    const p = document.createElement('div');
    p.className = `entrada__nome entrada__nome--${i + 1}`;
    [...txt].forEach((c) => {
      const s = document.createElement('span');
      s.className = 'letra'; s.textContent = c;
      p.append(s);
    });
    palco.append(p);
    return p;
  });
  document.body.append(palco);

  let escala = 1, posicoes = [];
  // monta a linha "Kauan Moacir" centralizada, diminuindo se não couber na tela
  function centralizar() {
    const e = getComputedStyle(nome);
    palavras.forEach((p) => {
      ['fontFamily', 'fontSize', 'fontWeight', 'fontVariationSettings', 'letterSpacing', 'lineHeight'].forEach((k) => { p.style[k] = e[k]; });
    });
    const larguras = palavras.map((p) => p.offsetWidth);
    const altura = palavras[0].offsetHeight;
    const espaco = parseFloat(e.fontSize) * 0.26;
    const total = larguras[0] + espaco + larguras[1];
    escala = Math.min(1, (innerWidth * 0.86) / total);
    let x = (innerWidth - total * escala) / 2;
    const y = (innerHeight - altura * escala) / 2;
    posicoes = palavras.map((p, i) => {
      const pos = { x, y };
      p.style.transform = `translate(${x}px, ${y}px) scale(${escala})`;
      x += (larguras[i] + espaco) * escala;
      return pos;
    });
  }

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  let pulou = false;
  const pular = () => { pulou = true; };
  palco.addEventListener('pointerdown', pular);
  addEventListener('keydown', pular, { once: true });

  async function digitar() {
    palavras[0].prepend(cursor);
    await espera(550);
    for (const p of palavras) {
      if (p !== palavras[0]) { p.prepend(cursor); if (!pulou) await espera(130); }
      cursor.classList.add('digitando');
      for (const s of p.querySelectorAll('.letra')) {
        s.classList.add('on');
        s.after(cursor);
        // ritmo humano: um pouco irregular
        if (!pulou) await espera(70 + Math.random() * 55);
      }
      cursor.classList.remove('digitando');
    }
    if (!pulou) await espera(560);
  }

  async function voar() {
    cursor.classList.add('some');
    await espera(pulou ? 0 : 180);
    cursor.remove();
    // letras viram texto corrido (igual ao nome de verdade, com o mesmo espaçamento entre letras)
    palavras.forEach((p, i) => { p.textContent = textos[i]; });
    // libera a página e mede onde cada linha do nome de verdade está
    raiz.classList.add('nome-voando');
    raiz.classList.remove('entrando');
    const destinos = reais.map((l) => l.getBoundingClientRect());
    const DUR = 1250;
    const voos = palavras.map((p, i) => {
      const a = posicoes[i], b = destinos[i];
      const meio = { x: a.x + (b.x - a.x) * 0.5, y: a.y + (b.y - a.y) * 0.5 };
      // "Moacir" faz uma curva: primeiro desce, depois vai para a esquerda
      if (i === 1) { meio.x = a.x + (b.x - a.x) * 0.32; meio.y = a.y + (b.y - a.y) * 0.7; }
      const esc = escala + (1 - escala) * 0.5;
      return p.animate([
        { transform: `translate(${a.x}px, ${a.y}px) scale(${escala})` },
        { transform: `translate(${meio.x}px, ${meio.y}px) scale(${esc})`, offset: 0.5 },
        { transform: `translate(${b.x}px, ${b.y}px) scale(1)` },
      ], { duration: DUR, delay: i * 90, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
    });
    // segurança: se a aba ficar em segundo plano ou algo segurar a animação, termina assim mesmo
    await Promise.race([Promise.all(voos.map((v) => v.finished.catch(() => {}))), espera(DUR + 1500)]);
    // troca instantânea: o nome de verdade está exatamente no mesmo lugar
    raiz.classList.remove('nome-voando');
    palco.remove();
    sessionStorage.setItem('entrada', '1');
    document.dispatchEvent(new Event('entrada:fim'));
  }

  const fontes = document.fonts ? Promise.race([document.fonts.ready, espera(1500)]) : Promise.resolve();
  fontes.then(async () => {
    centralizar();
    addEventListener('resize', centralizar);
    await digitar();
    palavras.forEach((p) => p.querySelectorAll('.letra').forEach((s) => s.classList.add('on')));
    removeEventListener('resize', centralizar);
    await voar();
  });
})();
