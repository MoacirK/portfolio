// Rolagem fluida (inércia na roda do mouse) e cenas que acompanham a rolagem.
// Usado no portfólio e na página de serviços. No celular a inércia é a do próprio aparelho.
(() => {
  const raiz = document.documentElement;
  const calmo = false; // as animações ficam ligadas para todos, no portfólio e nos serviços
  const comMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cenas = [...document.querySelectorAll('[data-cena]')];
  const limitar = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  let vh = innerHeight, vw = innerWidth, maximo = 0;

  // onde cada coisa está na página: mede uma vez e guarda, para não parar o navegador a cada quadro
  const lugares = new Map();
  function lugar(el) {
    let l = lugares.get(el);
    if (!l) { const r = el.getBoundingClientRect(); l = { x: r.left, y: r.top + scrollY, l: r.width, h: r.height }; lugares.set(el, l); }
    return l;
  }
  // só quem usa o valor da rolagem recebe; o resto da seção não é recalculado
  const usam = (c) => { const l = [...c.querySelectorAll(c.matches('[data-palavras]') ? 'span' : '[data-segue]')]; return l.length ? l : [c]; };
  const topoDe = (el) => el.getBoundingClientRect().top + scrollY;
  function medir() {
    vw = innerWidth; vh = raiz.clientHeight; maximo = raiz.scrollHeight - innerHeight;
    lugares.clear();
    cenas.forEach((c) => { c._e = c._p = null; c._topo = topoDe(c); c._alt = c.offsetHeight; c._usam = usam(c); });
    pedir();
  }

  /* ---------- Inércia: a roda do mouse empurra e a página desliza até parar ---------- */
  let alvo = scrollY, atual = scrollY, anda = 0, ultimo = 0, suave = null;
  const fim = () => raiz.scrollHeight - innerHeight;
  // partes conduzidas pela rolagem: a roda não atravessa tudo de uma vez
  const lentas = [...document.querySelectorAll('[data-devagar]')];
  const segura = () => lentas.some((l) => { const r = lugar(l); return r.h > vh * 1.3 && r.y - atual < 1 && r.y + r.h - atual > vh + 1; });
  function passo(t) {
    const dt = Math.min(120, t - ultimo || 16); ultimo = t;
    if (suave) {
      suave.t0 ??= t;
      const q = Math.min(1, (t - suave.t0) / suave.dura), c = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
      atual = suave.de + (alvo - suave.de) * c;
      if (q >= 1) atual = alvo;
    } else { if (lentas.length && segura()) alvo = limitar(alvo, atual - vh * .26, atual + vh * .26); atual += (alvo - atual) * (1 - Math.exp(-dt / 170)); }
    if (Math.abs(alvo - atual) < .4 && !(suave && t - suave.t0 < suave.dura)) { atual = alvo; anda = 0; suave = null; scrollTo(0, atual); return; }
    scrollTo(0, atual);
    anda = requestAnimationFrame(passo);
  }
  function empurrar() { if (!anda) { atual = scrollY; ultimo = performance.now(); anda = requestAnimationFrame(passo); } }
  function parar() { if (anda) cancelAnimationFrame(anda); anda = 0; suave = null; alvo = atual = scrollY; }
  function rolaPorDentro(el, dy) {
    for (let n = el; n && n !== document.body && n !== raiz; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY) && (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return true;
    }
    return false;
  }
  if (comMouse && !calmo) {
    raiz.classList.add('com-inercia');
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || rolaPorDentro(e.target, e.deltaY)) return;
      e.preventDefault();
      if (!anda) alvo = scrollY;
      suave = null;
      alvo = limitar(alvo + e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1), 0, fim());
      empurrar();
    }, { passive: false });
    // teclado, barra de rolagem e toque continuam do navegador
    addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) parar(); });
    addEventListener('pointerdown', parar, { passive: true });
  }

  /* ---------- Ir até uma seção (links do menu, #endereço) ---------- */
  function irPara(el, folga, jaChegou) {
    const y = limitar(topoDe(el) - (folga ?? (el.matches('main, section') ? 0 : 96)), 0, fim());
    if (calmo || jaChegou) { parar(); scrollTo(0, y); alvo = atual = y; return; }
    if (anda) cancelAnimationFrame(anda);
    anda = 0; alvo = y; suave = { de: scrollY, t0: null, dura: limitar(500 + Math.abs(y - scrollY) * .14, 600, 1400) }; empurrar();
  }
  addEventListener('touchstart', () => { if (suave) parar(); }, { passive: true });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const el = a.hash.length > 1 && document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    irPara(el);
    history.replaceState(null, '', a.hash === '#topo' ? location.pathname + location.search : a.hash);
    const foco = el.querySelector('h1, h2, h3') || el;
    if (!foco.hasAttribute('tabindex')) foco.setAttribute('tabindex', '-1');
    foco.focus({ preventScroll: true });
  });
  // Tab durante o deslize: quem manda é o foco
  document.addEventListener('focusin', (e) => { if (anda && !suave && e.target.matches(':focus-visible')) parar(); });

  /* ---------- Desenho por quadro: só enquanto a página se mexe ---------- */
  let pedido = 0;
  function pedir() { if (!pedido) pedido = requestAnimationFrame(desenhar); }
  function desenhar() {
    pedido = 0;
    const y = scrollY;
    if (!anda) alvo = atual = y;
    for (const c of cenas) {
      // entra: 0 quando aponta embaixo da tela, 1 quando sai por cima. presa: 0 a 1 enquanto fica presa
      const entra = limitar((y + vh - c._topo) / (vh + c._alt)), presa = c._alt > vh + 2 ? limitar((y - c._topo) / (c._alt - vh)) : limitar((y + vh - c._topo) / vh);
      if (c._e !== entra) { c._e = entra; for (const u of c._usam) u.style.setProperty('--entra', entra.toFixed(4)); }
      if (c._p !== presa) { c._p = presa; for (const u of c._usam) u.style.setProperty('--p', presa.toFixed(4)); }
    }
    dispatchEvent(new CustomEvent('desliza', { detail: { y, vh, fim: maximo } }));
  }
  addEventListener('scroll', pedir, { passive: true });
  // no celular a barra do navegador muda a altura: só mede de novo quando a largura muda ou o conteúdo cresce
  addEventListener('resize', () => { if (comMouse || innerWidth !== vw) medir(); });
  if ('ResizeObserver' in window) { let vez = 0; new ResizeObserver(() => { cancelAnimationFrame(vez); vez = requestAnimationFrame(medir); }).observe(document.body); }
  document.fonts?.ready.then(medir);
  addEventListener('load', medir);

  /* ---------- Entrada dos blocos ---------- */
  const itens = document.querySelectorAll('[data-surge]');
  if (calmo || !('IntersectionObserver' in window)) itens.forEach((i) => i.classList.add('surgiu'));
  else {
    const o = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('surgiu'); o.unobserve(x.target); } }), { rootMargin: '0px 0px -9% 0px', threshold: .08 });
    itens.forEach((i) => o.observe(i));
  }

  /* ---------- Caixas que abrem: deslizam ao abrir e fechar; um novo toque no meio do caminho inverte dali mesmo ---------- */
  // é curto e responde ao toque, então vale também para quem pediu menos movimento (só mais rápido e sem o texto subir)
  // a lista de ferramentas tem a própria animação, com os trens
  document.querySelectorAll(calmo ? 'details' : 'details:not(.ferr__todas)').forEach((caixa) => {
    const titulo = caixa.querySelector('summary'), resposta = titulo.nextElementSibling;
    let anima = null;
    titulo.addEventListener('click', (event) => {
      event.preventDefault();
      const abrir = !caixa.open || caixa.classList.contains('fechando');
      const de = caixa.offsetHeight, visivel = anima ? getComputedStyle(resposta).opacity : abrir ? 0 : 1;
      anima?.forEach((a) => a.cancel());
      caixa.open = true;
      caixa.classList.toggle('fechando', !abrir);
      const borda = caixa.offsetHeight - caixa.clientHeight;
      const ate = abrir ? caixa.offsetHeight : titulo.offsetHeight + borda;
      const tempo = { duration: calmo ? 240 : abrir ? 420 : 320, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' };
      caixa.style.overflow = 'hidden';
      const desta = anima = [
        caixa.animate({ height: [`${de}px`, `${ate}px`] }, tempo),
        resposta.animate({ opacity: [visivel, abrir ? 1 : 0], ...(!calmo && { transform: abrir ? ['translateY(-.6rem)', 'none'] : ['none', 'translateY(-.6rem)'] }) }, tempo),
      ];
      desta[0].onfinish = () => {
        if (!abrir) caixa.open = false;
        caixa.classList.remove('fechando'); caixa.style.overflow = '';
        desta.forEach((a) => a.cancel()); anima = null;
      };
    });
  });

  medir();
  // Espera o aparelho desocupar (6 quadros seguidos sem engasgo, no máximo 4 s) e a aba estar à vista
  const folga = () => new Promise((pronto) => {
    if (document.hidden) return document.addEventListener('visibilitychange', () => folga().then(pronto), { once: true });
    let seguidos = 0, antes = performance.now();
    const limite = antes + 4000;
    requestAnimationFrame(function ve() {
      const agora = performance.now();
      seguidos = agora - antes < 50 ? seguidos + 1 : 0;
      antes = agora;
      if (seguidos > 5 || agora > limite) pronto(); else requestAnimationFrame(ve);
    });
  });
  window.deslize = { folga, irPara, medir, lugar, calmo, comMouse, fim: () => maximo };
})();
