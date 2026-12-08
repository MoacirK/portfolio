const raiz = document.documentElement;
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const temMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ---------- Faixas de ferramentas: duplica os itens para o movimento não ter fim ----------
if (!menosMovimento) {
  document.querySelectorAll('.faixa__trilho').forEach((trilho) => {
    [...trilho.children].forEach((item) => {
      const copia = item.cloneNode(true);
      copia.setAttribute('aria-hidden', 'true');
      copia.removeAttribute('tabindex');
      trilho.appendChild(copia);
    });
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
addEventListener('scroll', atualizarProgresso, { passive: true });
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
  document.addEventListener('mousemove', (e) => {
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
  });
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
