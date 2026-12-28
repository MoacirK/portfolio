// Portfólio: idioma, menu, palavras que acendem e o vídeo do projeto.
const raiz = document.documentElement;
const { calmo } = window.deslize;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.getElementById('ano').textContent = new Date().getFullYear();

/* ---------- Trens de ferramentas: cópias para nunca acabar (antes do idioma, para traduzir todas) ---------- */
// leitor de tela e teclado ficam só com a original
const ANTES = screen.width > 2200 ? 2 : 1; // cópias que vêm antes da original
const itensDaFila = new Map();
$$('.fila').forEach((ul) => {
  const itens = [...ul.children];
  itens.forEach((li) => li.insertAdjacentHTML('beforeend', '<span class="chassi" aria-hidden="true"><i></i><i></i></span>'));
  itensDaFila.set(ul, itens);
  for (let n = 0; n < ANTES + 2; n++) itens.forEach((li) => {
    const c = li.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.firstElementChild.tabIndex = -1;
    if (n < ANTES) itens[0].before(c); else ul.append(c);
  });
});

/* ---------- Idioma ---------- */
const META_PT = { titulo: document.title, descricao: document.querySelector('meta[name="description"]').content };
const ATRIBUTOS = { i18n: null, i18nAria: 'aria-label', i18nAlt: 'alt' };
const originais = new Map();
for (const chave in ATRIBUTOS) {
  const nome = 'data-' + chave.replace(/[A-Z]/g, (l) => '-' + l.toLowerCase());
  $$(`[${nome}]`).forEach((el) => {
    const atr = ATRIBUTOS[chave];
    originais.set({ el, atr, id: el.getAttribute(nome) }, atr ? el.getAttribute(atr) : el.innerHTML);
  });
}
let idioma = 'pt';
try { idioma = localStorage.getItem('idioma') === 'en' ? 'en' : 'pt'; } catch { /* sem armazenamento */ }
const FRASES = {
  pt: [['sites', 'modernos'], ['automações', 'em Python'], ['chatbots', 'com IA'], ['sistemas', 'web']],
  en: [['modern', 'websites'], ['Python', 'automations'], ['AI', 'chatbots'], ['web', 'systems']],
};
const MENSAGEM = {
  pt: 'Olá, Kauan! Vi seu portfólio e quero pedir um orçamento.',
  en: 'Hi, Kauan! I saw your portfolio and would like a quote.',
};
const rotativos = $$('.rotativo'), pontoGira = document.querySelector('.hero__fim .ponto');
let vez = 0;
const escrever = () => rotativos.forEach((r, i) => { r.textContent = FRASES[idioma][vez][i]; });

function aplicarIdioma() {
  const en = idioma === 'en';
  raiz.lang = en ? 'en' : 'pt-BR';
  document.title = en ? META_EN.titulo : META_PT.titulo;
  document.querySelector('meta[name="description"]').content = en ? META_EN.descricao : META_PT.descricao;
  originais.forEach((pt, { el, atr, id }) => {
    const texto = en && TRADUCOES_EN[id] ? TRADUCOES_EN[id] : pt;
    if (atr) el.setAttribute(atr, texto); else el.innerHTML = texto;
  });
  $$('[data-whatsapp]').forEach((a) => { a.href = `${a.href.split('?')[0]}?text=${encodeURIComponent(MENSAGEM[idioma])}`; });
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === idioma)));
  escrever();
  separarPalavras();
  window.deslize.medir();
}

/* ---------- Frase do Sobre: cada palavra acende conforme a página desliza ---------- */
function separarPalavras() {
  $$('[data-palavras]').forEach((p) => {
    const lista = p.textContent.trim().split(/\s+/);
    p.innerHTML = lista.map((w, i) => `<span style="--k:${(i / lista.length).toFixed(3)}">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ');
  });
}
$$('[data-lang]').forEach((b) => b.addEventListener('click', () => {
  idioma = b.dataset.lang;
  try { localStorage.setItem('idioma', idioma); } catch { /* sem armazenamento */ }
  aplicarIdioma();
}));
aplicarIdioma();

/* ---------- "Eu faço ...": a frase gira ---------- */
if (!calmo) {
  setInterval(() => {
    // quando a página desce, a bolinha sai daqui: a frase espera
    if (document.hidden || scrollY > 2 || raiz.classList.contains('abre')) return;
    rotativos.forEach((r) => r.classList.add('troca'));
    setTimeout(() => {
      const antes = pontoGira.offsetLeft;
      vez = (vez + 1) % FRASES.pt.length;
      escrever();
      rotativos.forEach((r) => r.classList.replace('troca', 'chega'));
      requestAnimationFrame(() => requestAnimationFrame(() => rotativos.forEach((r) => r.classList.remove('chega'))));
      // a bolinha rola até o fim da palavra nova
      const falta = antes - pontoGira.offsetLeft;
      pontoGira.animate({ transform: [`translateX(${falta}px)`, 'none'] }, { duration: 420, easing: 'cubic-bezier(.3, 1.3, .5, 1)' }).onfinish = () => dispatchEvent(new Event('bolinha'));
    }, 280);
  }, 2800);
}

/* ---------- Menu ---------- */
const menu = document.getElementById('menu');
const botaoMenu = document.querySelector('.menu-botao');
function abrirMenu(aberto) {
  menu.classList.toggle('is-aberto', aberto);
  botaoMenu.setAttribute('aria-expanded', String(aberto));
  botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
}
botaoMenu.addEventListener('click', () => abrirMenu(!menu.classList.contains('is-aberto')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) abrirMenu(false); });
document.addEventListener('click', (e) => { if (!e.target.closest('.topo')) abrirMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-aberto')) { abrirMenu(false); botaoMenu.focus(); } });

/* ---------- Vídeo do projeto: só carrega e toca quando aparece ---------- */
$$('video').forEach((v) => {
  if (calmo) { v.controls = true; return; }
  new IntersectionObserver(([x]) => { if (x.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: .3 }).observe(v);
});

/* ---------- Demonstrações: só andam quando estão na tela ---------- */
const olhaVivo = new IntersectionObserver((l) => l.forEach((x) => x.target.classList.toggle('vivo', x.isIntersecting)), { threshold: .15 });
$$('[data-vivo]').forEach((el) => olhaVivo.observe(el));

/* ---------- Ferramentas: os trens andam sozinhos, dá para arrastar, jogar e tocar ---------- */
(() => {
  const caixa = document.querySelector('.filas');
  const pausa = document.querySelector('.ferr__pausa');
  const filas = $$('.fila', caixa).map((ul) => {
    const itens = itensDaFila.get(ul);
    return { ul, itens, lis: [...ul.children], lado: Number(ul.dataset.fila), x: 0, ux: 0, v: 0, volta: 0, passo: 0, giro: 0, rodou: 0, alvo: null, espera: 0 };
  });
  const PASSO = calmo ? 0 : innerWidth < 761 ? 34 : 52; // px por segundo
  let forca = calmo ? 0 : 1, naTela = false, quadro = 0, antes = 0, dedo = null;
  if (calmo) pausa.hidden = true;

  /* faíscas: saem das rodas quando o trem é arrastado ou jogado com força */
  const tela = document.createElement('canvas'), tinta = tela.getContext('2d'), CORES = ['#FFD54A', '#FFA31A', '#FF6A00'];
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  let faiscas = [], sujo = false;
  tela.hidden = true; tela.className = 'faiscas'; tela.setAttribute('aria-hidden', 'true');
  caixa.append(tela);
  function soltarFaiscas(f, vel, dt) {
    const larg = f.lis[0].offsetWidth, sentido = Math.sign(vel), quer = Math.min(80, Math.abs(vel) / 12) * dt;
    for (let i = Math.max(0, Math.floor(-f.x / f.passo) - 1); i < f.lis.length; i++) {
      const x = f.x + f.lis[0].offsetLeft + i * f.passo;
      if (x > innerWidth) break;
      for (const roda of [larg * .13 + raio, larg * .87 - raio]) {
        for (let n = Math.floor(quer + Math.random()); n > 0 && faiscas.length < 420; n--) {
          const forte = 90 + Math.random() * Math.min(420, Math.abs(vel) * .45), sobe = Math.random() * .75 + .08;
          faiscas.push({ x: x + roda, y: f.chao, vx: -sentido * forte, vy: -forte * sobe - 40, chao: f.chao + 4, vida: 0, dura: .25 + Math.random() * .4, cor: CORES[Math.floor(Math.random() * 3)], g: 1.5 + Math.random() * 1.9 });
        }
      }
    }
  }
  function pintarFaiscas(dt) {
    if (!faiscas.length && !sujo) return;
    tinta.setTransform(dpr, 0, 0, dpr, 0, 0);
    tinta.clearRect(0, 0, tela.width, tela.height);
    faiscas = faiscas.filter((p) => (p.vida += dt) < p.dura);
    sujo = faiscas.length > 0;
    tela.hidden = !sujo;
    tinta.lineCap = 'round';
    for (const p of faiscas) {
      p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > p.chao) { p.y = p.chao; p.vy *= -.4; p.vx *= .7; }
      tinta.globalAlpha = 1 - (p.vida / p.dura) ** 2;
      tinta.strokeStyle = p.cor; tinta.lineWidth = p.g;
      tinta.beginPath(); tinta.moveTo(p.x, p.y); tinta.lineTo(p.x - p.vx * .055, p.y - p.vy * .055); tinta.stroke();
    }
    tinta.globalAlpha = 1;
  }

  let raio = 14, aberto = false;
  function medir() {
    raio = (caixa.querySelector('.chassi i').offsetWidth || 28) / 2;
    tela.width = caixa.clientWidth * dpr; tela.height = caixa.clientHeight * dpr;
    filas.forEach((f) => {
      const antiga = f.volta;
      f.passo = f.lis[1].offsetLeft - f.lis[0].offsetLeft; f.volta = f.passo * f.itens.length;
      f.x = antiga ? f.x / antiga * f.volta : -f.volta * ANTES; f.ux = f.x;
      const via = f.ul.parentElement;
      f.chao = via.offsetTop + f.ul.offsetHeight;
      pintar(f, true);
    });
  }
  // só os vagões que aparecem têm as rodas giradas
  function pintar(f, todas) {
    f.ul.style.transform = `translate3d(${f.x.toFixed(2)}px,0,0)`;
    const de = Math.max(0, Math.floor(-f.x / f.passo) - 1), ate = Math.min(f.lis.length - 1, de + Math.ceil(innerWidth / f.passo) + 2);
    if (todas || f.de !== de) { f.de = de; f.lis.forEach((li, i) => li.classList.toggle('perto', i >= de && i <= ate)); }
    // devagar, a roda só precisa ser redesenhada a cada 7 graus
    else if (Math.abs(f.giro - f.rodou) < .12) return;
    f.rodou = f.giro;
    for (let i = de; i <= ate; i++) for (const r of f.lis[i].lastElementChild.children) r.style.rotate = `${f.giro.toFixed(3)}rad`;
  }
  function andar(t) {
    const dt = Math.min(50, t - antes) / 1000; antes = t;
    for (const f of filas) {
      const pega = dedo && dedo.f === f && dedo.mexeu;
      if (!pega) {
        if (f.alvo !== null) {
          f.x += (f.alvo - f.x) * (1 - Math.exp(-dt * 7)); f.v = 0;
          if (t > f.espera) f.alvo = null;
        } else {
          // depois de jogada, volta aos poucos ao próprio passo
          const quer = -f.lado * PASSO * forca * (f.sobre ? .3 : 1);
          f.v += (quer - f.v) * (1 - Math.exp(-dt * (aberto ? 9 : 2.6)));
          f.x += f.v * dt;
        }
      }
      f.giro += (f.x - f.ux) / raio;
      const vel = (f.x - f.ux) / Math.max(dt, .004);
      if (!calmo && f.alvo === null && Math.abs(vel) > 130 && (pega || Math.abs(f.v) > 260)) soltarFaiscas(f, vel, dt);
      if (f.alvo === null) { // sempre com vagões dos dois lados
        const antesX = f.x;
        while (f.x > -f.volta * (ANTES - .5)) f.x -= f.volta;
        while (f.x <= -f.volta * (ANTES + .5)) f.x += f.volta;
        if (pega) dedo.x0 += f.x - antesX;
      }
      f.ux = f.x;
      pintar(f);
    }
    pintarFaiscas(dt);
    quadro = naTela && !document.hidden ? requestAnimationFrame(andar) : 0;
  }
  function ligar() { if (!quadro && naTela && !document.hidden) { antes = performance.now(); quadro = requestAnimationFrame(andar); } }

  // leva o vagão ao meio usando sempre a cópia original: assim nunca falta trem de nenhum lado
  function centrar(f, b) {
    const n = f.lis.indexOf(b.parentElement) % f.itens.length;
    f.alvo = innerWidth / 2 - (f.volta * ANTES + n * f.passo + f.lis[0].offsetLeft + f.lis[0].offsetWidth / 2);
    const pulo = Math.round((f.alvo - f.x) / f.volta) * f.volta;
    f.x += pulo; f.ux += pulo;
    f.espera = performance.now() + 4500;
  }
  function escolher(b) {
    const f = filas.find((q) => q.ul.contains(b)), ligado = b.getAttribute('aria-pressed') === 'true';
    $$('[aria-pressed="true"]', caixa).forEach((o) => o.setAttribute('aria-pressed', 'false'));
    if (ligado) { f.alvo = null; return; }
    const n = f.lis.indexOf(b.parentElement) % f.itens.length;
    f.lis.forEach((li, i) => { if (i % f.itens.length === n) li.firstElementChild.setAttribute('aria-pressed', 'true'); });
    centrar(f, b);
  }

  caixa.addEventListener('pointerdown', (e) => {
    const f = filas.find((q) => q.ul.contains(e.target));
    if (!f || e.button) return;
    dedo = { f, id: e.pointerId, px: e.clientX, x0: f.x, mexeu: false, ux: e.clientX, ut: e.timeStamp, v: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dx = e.clientX - dedo.px;
    if (!dedo.mexeu && Math.abs(dx) > 6) { dedo.mexeu = true; dedo.f.alvo = null; caixa.classList.add('pega'); }
    if (!dedo.mexeu) return;
    dedo.f.x = dedo.x0 + dx;
    const dt = Math.max(1, e.timeStamp - dedo.ut);
    dedo.v = dedo.v * .6 + (e.clientX - dedo.ux) / dt * 1000 * .4; dedo.ux = e.clientX; dedo.ut = e.timeStamp;
  });
  let arrastou = false;
  function soltar(e) {
    if (!dedo || e.pointerId !== dedo.id) return;
    arrastou = dedo.mexeu;
    if (dedo.mexeu) dedo.f.v = e.timeStamp - dedo.ut > 90 ? 0 : Math.max(-2600, Math.min(2600, dedo.v));
    dedo = null; caixa.classList.remove('pega');
    setTimeout(() => { arrastou = false; });
  }
  addEventListener('pointerup', soltar);
  addEventListener('pointercancel', soltar);
  caixa.addEventListener('dragstart', (e) => e.preventDefault());
  caixa.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !arrastou) escolher(b); });
  caixa.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) centrar(filas.find((q) => q.ul.contains(e.target)), e.target); });
  filas.forEach((f) => {
    f.ul.addEventListener('pointerenter', (e) => { f.sobre = e.pointerType === 'mouse'; });
    f.ul.addEventListener('pointerleave', () => { f.sobre = false; });
  });

  // alavanca: um toque troca de lado; arrastando, as filas obedecem à posição
  const GRAU = 34;
  let puxa = null, puxou = false;
  function por(n, solta) {
    forca = n;
    pausa.style.setProperty('--g', `${(-GRAU + n * GRAU * 2).toFixed(1)}deg`);
    pausa.classList.toggle('na-mao', !solta);
    pausa.setAttribute('aria-pressed', String(n < .5));
  }
  pausa.addEventListener('pointerdown', (e) => { if (!e.button) { puxa = { id: e.pointerId, px: e.clientX }; puxou = false; } });
  addEventListener('pointermove', (e) => {
    if (!puxa || e.pointerId !== puxa.id || (!puxou && Math.abs(e.clientX - puxa.px) < 5)) return;
    puxou = true;
    const r = pausa.querySelector('.alavanca__caixa').getBoundingClientRect();
    const g = Math.atan2(e.clientX - (r.left + r.width / 2), Math.max(30, r.bottom - e.clientY)) * 180 / Math.PI;
    por(Math.min(1, Math.max(0, (g + GRAU) / GRAU / 2)));
  });
  const largar = (e) => { if (puxa && e.pointerId === puxa.id) { puxa = null; if (puxou) por(forca < .5 ? 0 : 1, true); } };
  addEventListener('pointerup', largar);
  addEventListener('pointercancel', largar);
  pausa.addEventListener('click', () => { if (puxou) { puxou = false; return; } por(forca < .5 ? 1 : 0, true); });

  /* "Ver como eu uso cada uma": o trem para, as ferramentas pulam dele e cada uma cai no seu lugar; ao fechar, voltam */
  const lista = document.querySelector('.ferr__todas'), cairEm = $$('li', lista), secao = document.getElementById('ferramentas');
  const vagoes = filas.flatMap((f) => f.itens.map((li, n) => ({ f, n, li })));
  let andava = 1, ocupado = false;
  const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  function marcar(v, fora) { v.f.lis.forEach((li, i) => { if (i % v.f.itens.length === v.n) li.classList.toggle('saiu', fora); }); }
  // distância entre o lugar na lista e o vagão mais perto do meio da tela
  function caminho(v, li) {
    let melhor = null;
    v.f.lis.forEach((c, i) => {
      if (i % v.f.itens.length !== v.n) return;
      const r = c.firstElementChild.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - innerWidth / 2);
      if (!melhor || d < melhor.d) melhor = { d, r };
    });
    const a = melhor.r, b = li.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, s: a.height / b.height };
  }
  // voo em arco contínuo, sem trancos: acelera e pousa devagar
  function arco({ x, y, s }, alto, lado, volta) {
    const quadros = [], N = 30;
    for (let k = 0; k <= N; k++) {
      const t = k / N, e = t * t * t * (t * (t * 6 - 15) + 10), falta = volta ? e : 1 - e, sobe = Math.sin(Math.PI * e) * alto;
      quadros.push({ transform: `translate(${(x * falta).toFixed(1)}px,${(y * falta - sobe).toFixed(1)}px) scale(${(1 + (s - 1) * falta).toFixed(4)}) rotate(${(Math.sin(Math.PI * e) * lado).toFixed(2)}deg)` });
    }
    return quadros;
  }
  async function descer() {
    ocupado = true; aberto = true; andava = forca; por(0, true);
    $$('[aria-pressed="true"]', caixa).forEach((o) => o.setAttribute('aria-pressed', 'false'));
    filas.forEach((f) => { f.alvo = null; });
    await dorme(420); // espera frear
    lista.open = true; lista.classList.add('pulando'); ligar();
    window.deslize.medir();
    window.deslize.irPara(caixa, 24);
    const rotas = vagoes.map((v, i) => caminho(v, cairEm[i]));
    await Promise.all(vagoes.map(async (v, i) => {
      const li = cairEm[i], atraso = 120 + i * 60;
      const a = li.animate(arco(rotas[i], 70, i % 2 ? 3 : -3, false), { duration: 1500, delay: atraso, fill: 'backwards' });
      li.style.visibility = 'hidden';
      await dorme(atraso); li.style.visibility = ''; marcar(v, true);
      await a.finished.catch(() => {});
    }));
    lista.classList.remove('pulando'); ocupado = false;
  }
  async function subir() {
    ocupado = true; lista.classList.add('pulando');
    por(0, true);
    window.deslize.irPara(caixa, 24);
    await dorme(120);
    const rotas = vagoes.map((v, i) => caminho(v, cairEm[i]));
    await Promise.all(vagoes.map(async (v, i) => {
      const li = cairEm[i];
      const a = li.animate(arco(rotas[i], 55, i % 2 ? -3 : 3, true), { duration: 1150, delay: (vagoes.length - 1 - i) * 35, fill: 'forwards' });
      await a.finished.catch(() => {});
      marcar(v, false); li.style.visibility = 'hidden'; a.cancel();
    }));
    lista.open = false; lista.classList.remove('pulando'); cairEm.forEach((li) => { li.style.visibility = ''; });
    aberto = false; ocupado = false; por(andava < .5 ? 0 : 1, true); ligar();
    window.deslize.medir(); window.deslize.irPara(secao);
  }
  if (!calmo) lista.querySelector('summary').addEventListener('click', (e) => {
    e.preventDefault();
    if (!ocupado) (lista.open ? subir : descer)();
  });

  new IntersectionObserver(([x]) => { naTela = x.isIntersecting; caixa.classList.toggle('andando', naTela); ligar(); }, { rootMargin: '80px' }).observe(caixa);
  document.addEventListener('visibilitychange', ligar);
  new ResizeObserver(medir).observe(caixa);
  medir();
})();

/* ---------- Seção atual no menu ---------- */
const links = $$('a[href^="#"]', menu).map((a) => [a, document.querySelector(a.hash)]);
const barra = document.getElementById('barra');
addEventListener('desliza', ({ detail: { y, vh } }) => {
  barra.classList.toggle('topo--limpo', y < vh * .5);
  let atual = null;
  for (const [a, s] of links) if (window.deslize.lugar(s).y <= y + vh * .4) atual = a;
  if (menu._atual === atual) return;
  menu._atual = atual;
  links.forEach(([a]) => a.toggleAttribute('data-atual', a === atual));
});

/* ---------- Aberta por um link de seção (ex.: /#projetos) ---------- */
addEventListener('load', () => {
  const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (el) window.deslize.irPara(el, 0, true);
});
