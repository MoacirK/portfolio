// Cenas que respondem à rolagem e à mão: a página que cobre o começo, a bolinha verde,
// o crachá pendurado, a trajetória e as peças que se mexem.
(() => {
  const { calmo, comMouse, lugar } = window.deslize;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const limitar = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const macio = (a, b, x) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const raiz = document.documentElement;
  if (calmo) return;
  raiz.classList.add('mov');

  /* ---------- Abertura: a bolinha quica em cima da logo enquanto carrega e depois vai morar no nome ---------- */
  (async () => {
    const tela = $('.abertura');
    if (!raiz.classList.contains('abre')) return tela.remove();
    window.abriu = true;
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    const travar = (e) => { if (e.type !== 'keydown' || /^(Arrow|Page|Home|End| )/.test(e.key)) e.preventDefault(); };
    const eventos = ['wheel', 'touchmove', 'keydown'], opc = { passive: false, capture: true };
    eventos.forEach((n) => addEventListener(n, travar, opc));
    const encher = (n) => tela.style.setProperty('--carga', n);
    const foto = $('.hero__foto img');
    const letra = (document.fonts?.load('800 1em "Bricolage Grotesque"') ?? Promise.resolve()).catch(() => {}).then(() => encher(.55));
    const imagem = foto.decode().catch(() => {}).then(() => letra).then(() => encher(1));
    await Promise.race([Promise.all([letra, imagem, espera(1500)]), espera(15000)]);
    await window.deslize.folga();
    try {
      const bolinha = $('.abertura .ponto'), pula = $('.abertura__pula'), destino = $('.hero__titulo .ponto');
      const a = bolinha.getBoundingClientRect();
      pula.style.animation = 'none';
      const b = bolinha.getBoundingClientRect(), d = destino.getBoundingClientRect(), k = d.width / b.width;
      const x0 = a.left - b.left, y0 = a.top - b.top, x1 = d.left + d.width / 2 - b.left - b.width / 2, y1 = d.top + d.height / 2 - b.top - b.height / 2;
      raiz.classList.add('abrindo');
      if (scrollY < innerHeight * .3) {
        const alto = Math.min(y0, y1) - innerHeight * .16;
        const voo = bolinha.animate([
          { transform: `translate(${x0}px,${y0}px)`, easing: 'cubic-bezier(.2,.6,.4,1)' },
          { transform: `translate(${x0 + (x1 - x0) * .5}px,${alto}px) scale(${(1 + k) / 2})`, offset: .46, easing: 'cubic-bezier(.6,0,.85,.5)' },
          { transform: `translate(${x1}px,${y1}px) scale(${k})` },
        ], { duration: 1050, fill: 'forwards' });
        await voo.finished;
      } else { bolinha.style.opacity = 0; await espera(900); }
      raiz.classList.add('pousou');
      tela.style.visibility = 'hidden';
    } finally {
      eventos.forEach((n) => removeEventListener(n, travar, opc));
      await espera(1100);
      raiz.classList.remove('abre', 'abrindo', 'pousou');
      tela.remove();
    }
  })();


  /* ---------- O Sobre passa por cima do começo e empurra a bolinha até o próprio título ---------- */
  const comeco = $('.hero'), sobre = $('#sobre');
  const saida = $('.hero__titulo .ponto'), chegada = $('#t-sobre .ponto');
  const bola = document.createElement('i');
  bola.className = 'bola ponto';
  bola.setAttribute('aria-hidden', 'true');
  document.body.append(bola);
  let fase = '', deOnde = null, medida = null;
  const fotoTopo = $('.hero__foto');
  addEventListener('bolinha', () => { medida = null; }); // a frase mudou de tamanho: mede de novo de onde ela sai
  function mudarFase(f) {
    if (f === fase) return;
    fase = f;
    bola.style.visibility = f === 'viaja' ? 'visible' : 'hidden';
    saida.style.visibility = f === 'comeco' ? '' : 'hidden';
    chegada.style.visibility = f === 'fim' ? '' : 'hidden';
  }
  function levarBola(y0 = scrollY) {
    const vh = lugar(comeco).h, borda = lugar(sobre).y - y0;
    const c = limitar(1 - borda / vh);
    if (comeco._c !== c) { comeco._c = c; for (const el of [comeco, fotoTopo]) el.style.setProperty('--c', c.toFixed(4)); }
    if (y0 < 2) return mudarFase('comeco');
    const fim = vh * .1;
    if (borda <= fim) return mudarFase('fim');
    // o começo fica parado enquanto é coberto: basta medir uma vez
    const m = lugar(comeco);
    if (medida !== m || raiz.classList.contains('abre')) { medida = m; deOnde = saida.getBoundingClientRect(); }
    const a = deOnde, g = lugar(chegada), b = { left: g.x, top: g.y - y0, width: g.l };
    const q = limitar((a.bottom - borda) / (a.bottom - fim));
    if (!q) return mudarFase('comeco');
    mudarFase('viaja');
    const pulo = macio(.5, 1, q), t = a.width + (b.width - a.width) * q;
    const x = a.left + (b.left - a.left) * macio(0, .96, q);
    const y = (borda - t) * (1 - pulo) + b.top * pulo - Math.sin(pulo * Math.PI) * vh * .11;
    bola.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(t / 40).toFixed(4)})`;
  }

  /* ---------- Bolinha dos outros títulos: cai e quica ---------- */
  const olhaPonto = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('caiu'); olhaPonto.unobserve(x.target); } }), { rootMargin: '0px 0px -18% 0px', threshold: 1 });
  $$('h2 .ponto').forEach((p) => { if (p !== chegada) { p.classList.add('cai'); olhaPonto.observe(p.closest('h2')); p.closest('h2').classList.add('tem-ponto'); } });

  /* ---------- Crachá: um corpo rígido pendurado por um cordão que dobra, mas não estica ---------- */
  (() => {
    const mural = $('.mural'), carta = $('.cracha'), fitas = $$('.cordao path'), pino = $('.pino');
    const N = 12, DT = 1 / 240, G = 2500, PRESILHA = 30;
    const VMAX = 2300, WMAX = 7, TORTO = .62; // limites para um arremesso forte não virar o crachá
    let prego, gancho, L, I, meio, topo, fio = [];
    let x, y, vx = 0, vy = 0, g = 0, w = 0; // centro do crachá, velocidade, ângulo e giro
    let solto = false, preso = false, quadro = 0, antes = 0, sobra = 0, naTela = false, mao = null, quieto = 0;
    const ponta = (ly) => ({ x: x - Math.sin(g) * ly, y: y + Math.cos(g) * ly }); // ponto no eixo do crachá
    function montar() {
      const larg = carta.offsetWidth, alt = carta.offsetHeight, t = carta.offsetTop;
      prego = { x: carta.offsetLeft + larg / 2, y: pino.offsetTop + pino.offsetHeight / 2 };
      gancho = { x: prego.x, y: t + parseFloat(getComputedStyle(carta).transformOrigin.split(' ')[1]) };
      x = prego.x; y = t + alt / 2; vx = vy = g = w = 0;
      meio = gancho.y - y; topo = meio - PRESILHA; // presilha e topo dela, a partir do centro
      L = y + topo - prego.y; I = (larg * larg + alt * alt) / 12;
      fio = Array.from({ length: N }, (_, i) => { const py = prego.y + L * i / (N - 1); return { x: x, y: py, ax: x, ay: py }; });
      mural._l = mural.offsetWidth; mural._h = alt;
    }
    function desenhar() {
      const c = ponta(meio), fim = N - 1;
      carta.style.transform = `translate3d(${(c.x - gancho.x).toFixed(2)}px,${(c.y - gancho.y).toFixed(2)}px,0) rotate(${g.toFixed(4)}rad)`;
      // duas fitas que saem do pino e se juntam na presilha
      fitas.forEach((f, k) => {
        const lado = k ? 1 : -1, p = fio.map((q, i) => [q.x + lado * 11 * (1 - i / fim), q.y - (i ? 0 : 6)]);
        let s = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
        for (let i = 1; i < fim; i++) s += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${((p[i][0] + p[i + 1][0]) / 2).toFixed(1)} ${((p[i][1] + p[i + 1][1]) / 2).toFixed(1)}`;
        f.setAttribute('d', `${s}L${p[fim][0].toFixed(1)} ${p[fim][1].toFixed(1)}`);
      });
    }
    // impulso num ponto do crachá, na direção n: freia o que passa do limite e corrige a sobra
    function segurar(p, nx, ny, excesso, volta) {
      const rx = p.x - x, ry = p.y - y, rn = rx * ny - ry * nx, k = 1 + rn * rn / I;
      const vn = (vx - w * ry) * nx + (vy + w * rx) * ny;
      if (vn > 0) { const j = -vn * (1 + (vn > 160 ? volta : 0)) / k; vx += j * nx; vy += j * ny; w += rn * j / I; }
      const c = -excesso * .6 / k; x += c * nx; y += c * ny; g += rn * c / I;
    }
    function passo() {
      vy += G * DT;
      if (mao) { // a mão puxa como um elástico curto, bem amortecido
        const c = Math.cos(g), s = Math.sin(g), rx = mao.lx * c - mao.ly * s, ry = mao.lx * s + mao.ly * c;
        const fx = (1500 * (mao.x - x - rx) - 62 * (vx - w * ry)) * DT, fy = (1500 * (mao.y - y - ry) - 62 * (vy + w * rx)) * DT;
        vx += fx; vy += fy; w += (rx * fy - ry * fx) / I; w *= 1 - 5 * DT;
      }
      if (Math.abs(g) > TORTO) w -= (g - Math.sign(g) * TORTO) * 260 * DT + w * 14 * DT;
      vx *= 1 - 1.15 * DT; vy *= 1 - .5 * DT; w *= 1 - 2.4 * DT;
      const v = Math.hypot(vx, vy); if (v > VMAX) { vx *= VMAX / v; vy *= VMAX / v; }
      w = limitar(w, -WMAX, WMAX);
      x += vx * DT; y += vy * DT; g += w * DT;
      if (!preso && ponta(topo).y - L >= prego.y) { preso = true; vy *= .45; w += .9; } // o cordão engata no pino
      if (preso) for (let k = 0; k < 4; k++) {
        let p = ponta(topo); const dx = p.x - prego.x, dy = p.y - prego.y, d = Math.hypot(dx, dy) || .001;
        if (d > L) segurar(p, dx / d, dy / d, d - L, .16);
        p = ponta(topo); const teto = prego.y + 14; // a presilha bate no pino e desce
        if (p.y < teto) segurar(p, 0, -1, teto - p.y, .2);
      }
      g = limitar(g, -1.15, 1.15);
      cordao();
    }
    // o cordão só acompanha: preso no pino e na presilha, com folga ele dobra
    function cordao() {
      const fim = N - 1, seg = L / fim, p = ponta(topo);
      for (const q of fio) { const mx = (q.x - q.ax) * .985, my = (q.y - q.ay) * .985; q.ax = q.x; q.ay = q.y; q.x += mx; q.y += my + G * DT * DT; }
      for (let k = 0; k < 14; k++) {
        const a = fio[0], b = fio[fim];
        b.x = p.x; b.y = p.y; a.x = preso ? prego.x : p.x; a.y = preso ? prego.y : p.y - L;
        for (let i = 0; i < fim; i++) {
          const m = fio[i], n = fio[i + 1], dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy) || .001;
          if (d <= seg) continue;
          const wm = i ? 1 : 0, wn = i + 1 < fim ? 1 : 0, f = (d - seg) / d / (wm + wn);
          m.x += dx * f * wm; m.y += dy * f * wm; n.x -= dx * f * wn; n.y -= dy * f * wn;
        }
      }
      fio[0].x = preso ? prego.x : p.x; fio[fim].x = p.x; fio[fim].y = p.y;
    }
    function girar(t) {
      sobra = Math.min(.05, sobra + (t - antes) / 1000); antes = t;
      while (sobra >= DT) { passo(); sobra -= DT; }
      desenhar();
      quieto = !mao && preso && Math.hypot(vx, vy) + Math.abs(w) * 200 < 3 ? quieto + 1 : 0;
      quadro = naTela && quieto < 40 ? requestAnimationFrame(girar) : 0;
    }
    function acordar() { quieto = 0; if (!quadro && naTela && solto) { antes = performance.now(); sobra = 0; quadro = requestAnimationFrame(girar); } }

    // já começa pendurado e parado; só balança com a rolagem ou com a mão
    montar(); solto = preso = true; desenhar();
    new IntersectionObserver(([e]) => {
      naTela = e.isIntersecting;
      if (!naTela && mao) soltar();
      acordar();
    }, { threshold: 0 }).observe(mural);

    const local = (e) => { const r = mural.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    // a mão só puxa até onde o cordão alcança
    function alcance() { const dx = mao.x - prego.x, dy = mao.y - prego.y, d = Math.hypot(dx, dy); if (d > mao.ate) { mao.x = prego.x + dx / d * mao.ate; mao.y = prego.y + dy / d * mao.ate; } }
    function soltar() { mao = null; mural.classList.remove('na-mao'); acordar(); }
    carta.addEventListener('pointerdown', (e) => {
      if (e.button || !preso) return;
      const p = local(e), c = Math.cos(g), s = Math.sin(g), dx = p.x - x, dy = p.y - y, lx = dx * c + dy * s, ly = dy * c - dx * s;
      mao = { id: e.pointerId, ...p, lx, ly, ate: L + Math.hypot(lx, ly - topo) };
      carta.setPointerCapture(e.pointerId);
      mural.classList.add('na-mao'); alcance(); acordar();
    });
    carta.addEventListener('pointermove', (e) => { if (mao && e.pointerId === mao.id) { Object.assign(mao, local(e)); alcance(); acordar(); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) carta.addEventListener(n, (e) => { if (mao && e.pointerId === mao.id) soltar(); });
    carta.addEventListener('dragstart', (e) => e.preventDefault());

    // rolar a página também balança um pouco
    let yAntes = scrollY;
    addEventListener('desliza', (e) => { const d = e.detail.y - yAntes; yAntes = e.detail.y; if (naTela && preso && !mao && Math.abs(d) > 2) { vx += limitar(d, -40, 40) * .9; acordar(); } });
    new ResizeObserver(() => { if (mural.offsetWidth === mural._l && carta.offsetHeight === mural._h) return; mao = null; montar(); preso = solto; if (solto) desenhar(); acordar(); }).observe(mural);
    document.fonts?.ready.then(() => { if (!solto) montar(); });
  })();

  /* ---------- Peças da trajetória: quadros em 3D tocados ao passar o mouse ou tocar ---------- */
  const COLUNAS = 5, QUADROS = 20;
  // um ajudante em segundo plano abre a folha e devolve os quadros prontos: a rolagem não espera
  const recortar = async (url, w, h, colunas, total) => {
    const folha = await createImageBitmap(await (await fetch(url)).blob()), quadros = [];
    for (let i = 0; i < total; i++) {
      const c = self.OffscreenCanvas ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
      c.getContext('2d').drawImage(folha, (i % colunas) * w, Math.floor(i / colunas) * h, w, h, 0, 0, w, h);
      quadros.push(c.transferToImageBitmap ? c.transferToImageBitmap() : c);
    }
    folha.close();
    return quadros;
  };
  let ajudante = null;
  const cortar = (url, w, h) => new Promise((ok) => {
    const aqui = () => recortar(url, w, h, COLUNAS, QUADROS).then(ok, () => ok(null));
    if (!window.OffscreenCanvas || !window.Worker) return aqui();
    try {
      ajudante ??= new Worker(URL.createObjectURL(new Blob([`const recortar=${recortar};onmessage=async({data:d})=>{try{const q=await recortar(...d);postMessage(q,q)}catch{postMessage(null)}}`], { type: 'text/javascript' })));
      ajudante.onmessage = ({ data }) => (data ? ok(data) : aqui());
      ajudante.onerror = aqui;
      ajudante.postMessage([url, w, h, COLUNAS, QUADROS]);
    } catch { aqui(); }
  });
  const pecas = $$('.peca').map((el) => {
    const img = $('img', el), tela = document.createElement('canvas');
    const p = { el, folha: null, n: 0, resta: 0, sobre: false, anda: 0, ultimo: 0 };
    const w = Number(img.getAttribute('width')), h = Number(img.getAttribute('height'));
    tela.width = w; tela.height = h; // mesma medida dos quadros
    const x = tela.getContext('2d');
    p.desenhar = () => { x.clearRect(0, 0, w, h); x.drawImage(p.folha[p.n], 0, 0); };
    p.rodar = (t) => {
      if (t - p.ultimo >= 62) {
        p.ultimo = t; p.n = (p.n + 1) % QUADROS; p.desenhar();
        if (!p.n && !p.sobre && --p.resta <= 0) { p.anda = 0; p.resta = 0; return; }
      }
      p.anda = requestAnimationFrame(p.rodar);
    };
    p.tocar = (vezes = 1) => { p.resta = Math.max(p.resta, vezes); if (p.folha && !p.anda) p.anda = requestAnimationFrame(p.rodar); };
    p.carregar = async () => {
      p.folha = await cortar(new URL(`assets/3d/passo-${el.dataset.peca}-quadros.webp`, document.baseURI).href, w, h);
      if (!p.folha) return; // sem os quadros, fica a imagem parada
      p.desenhar(); el.append(tela); el.classList.add('viva');
      if (p.resta) p.tocar(p.resta);
    };
    const li = el.closest('li');
    li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { p.sobre = true; p.tocar(); } });
    li.addEventListener('pointerleave', () => { p.sobre = false; });
    li.addEventListener('click', () => p.tocar());
    return p;
  });

  /* ---------- Trajetória: presa na tela enquanto carrega com a rolagem ---------- */
  const palco = $('.palco'), itens = $$('.traj li'), carga = $('.traj__carga'), bolaT = $('.traj__bola'), linha = bolaT.parentElement;
  const usamL = $$('[data-segue]', palco);
  let ultimoL = -1;
  // uma de cada vez e nas pausas da rolagem, para não engasgar (espera no máximo 0,9 s)
  let mexeu = 0;
  addEventListener('scroll', () => { mexeu = performance.now(); }, { passive: true });
  const parada = () => new Promise((ok) => { const limite = performance.now() + 900; (function ve() { const t = performance.now(); if (t - mexeu > 160 || t > limite) ok(); else setTimeout(ve, 80); })(); });
  new IntersectionObserver(async ([x], o) => { if (!x.isIntersecting) return; o.disconnect(); for (const p of pecas) { await parada(); await p.carregar().catch(() => {}); } }, { rootMargin: '1400px' }).observe(palco);
  // altura do caminho em cada ponto (mesma curva do desenho)
  const curva = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60; curva.push([1.5 * t * (1 - t) * (1 - t) + 1.5 * t * t * (1 - t) + t * t * t, 3 * t * t - 2 * t * t * t]); }
  function subida(l) {
    if (l >= 1) return 1;
    const s = Math.floor(l * 4), u = l * 4 - s, i = curva.findIndex((c) => c[0] >= u), a = curva[Math.max(0, i - 1)], b = curva[i];
    return (s + a[1] + (b[1] - a[1]) * (b[0] > a[0] ? (u - a[0]) / (b[0] - a[0]) : 0)) / 4;
  }
  function carregarTrajeto(y = scrollY, vh = innerHeight) {
    const r = lugar(palco), topo = r.y - y;
    if (topo > vh * 1.2 || topo + r.h < -vh * .2) return;
    const curto = innerWidth <= 1020, l = limitar(-topo / Math.max(1, r.h - vh) / .88);
    if (l !== ultimoL) {
      ultimoL = l;
      const t = lugar(linha);
      for (const u of usamL) u.style.setProperty('--l', l.toFixed(4));
      bolaT.style.translate = `${(l * t.l).toFixed(1)}px ${((curto ? .5 : 1 - subida(l)) * t.h).toFixed(1)}px`;
      const txt = `${Math.round(l * 100)}%`;
      if (carga.textContent !== txt) carga.textContent = txt;
    }
    const agora = Math.min(4, Math.round(l * 4));
    itens.forEach((li, i) => {
      const on = curto ? i === agora && topo < vh * .55 : topo < vh * .45 && l >= i / 4 - .012;
      li.classList.toggle('passou', curto && i < agora);
      if (li.classList.contains('on') !== on) { li.classList.toggle('on', on); if (on) pecas[i].tocar(); }
    });
  }

  /* ---------- O que eu faço: a rolagem conduz a demonstração, para a frente e para trás ---------- */
  const pf = $('.faco__palco'), fazeres = $$('.faz');
  const CICLO = [[.035, .66], [.05, .62], [.05, .8]]; // trecho útil de cada animação, sem o recomeço
  const SOLTAS = /pisca|fumaca/; // piscar e fumaça seguem sozinhos
  const demos = fazeres.map((f, i) => ({ f, el: $('.demo', f), ciclo: CICLO[i], anims: null, vai: 0, esta: 0 }));
  let ativo = -1, mostra = 0, vaiPara = 0, quadroDemo = 0, tDemo = 0;
  const largo = () => innerWidth > 1020;
  function pintarDemo(d, q) {
    d.anims ??= d.el.getAnimations({ subtree: true }).filter((a) => a.animationName && !SOLTAS.test(a.animationName)).map((a) => { a.pause(); return [a, a.effect.getComputedTiming().duration]; });
    const t = d.ciclo[0] + (d.ciclo[1] - d.ciclo[0]) * limitar(q / .86);
    for (const [a, dura] of d.anims) a.currentTime = t * dura;
  }
  function pintarPalco() {
    const n = Math.min(fazeres.length - 1, Math.floor(mostra));
    fazeres.forEach((f, i) => { const q = limitar(mostra - i).toFixed(3); if (f._q !== q) $('.faz__texto', f).style.setProperty('--f', f._q = q); });
    demos.forEach((d, i) => { if (i === n) pintarDemo(d, mostra - n); });
    if (n === ativo) return;
    ativo = n;
    fazeres.forEach((f, i) => { f.classList.toggle('on', i === n); $('button', f).setAttribute('aria-expanded', String(i === n)); });
  }
  // persegue a rolagem com velocidade máxima: mesmo passando rápido dá para ver acontecer
  const chegar = (de, ate, dt) => { const m = 1.15 * dt; return Math.abs(ate - de) < .001 ? ate : de + limitar((ate - de) * (1 - Math.exp(-dt / .11)), -m, m); };
  function andarDemo(t) {
    const dt = Math.min(.05, (t - tDemo) / 1000); tDemo = t; quadroDemo = 0;
    let falta = false;
    if (largo()) {
      if (vaiPara - mostra > 1) mostra = Math.floor(vaiPara); else if (mostra - vaiPara > 1) mostra = Math.ceil(vaiPara) - .001;
      mostra = chegar(mostra, vaiPara, dt); falta = mostra !== vaiPara; pintarPalco();
    } else for (const d of demos) if (d.esta !== d.vai) { d.esta = chegar(d.esta, d.vai, dt); falta ||= d.esta !== d.vai; pintarDemo(d, d.esta); }
    if (falta) quadroDemo = requestAnimationFrame(andarDemo);
  }
  function trocarDemo(y = scrollY, vh = raiz.clientHeight) {
    const r = lugar(pf), topo = r.y - y;
    if (topo > vh * 1.2 || topo + r.h < -vh * .2) return;
    if (largo()) vaiPara = limitar(-topo / Math.max(1, r.h - vh)) * fazeres.length;
    else for (const d of demos) d.vai = limitar((vh * .82 - lugar(d.el).y + y) / (vh * .66));
    if (demos.every((d) => d.vai === d.esta) && vaiPara === mostra) return;
    if (!quadroDemo) { tDemo = performance.now(); quadroDemo = requestAnimationFrame(andarDemo); }
  }
  pintarPalco();
  demos.forEach((d) => pintarDemo(d, 0));
  addEventListener('resize', () => { demos.forEach((d) => { d.anims = null; pintarDemo(d, largo() ? 0 : d.esta); }); pintarPalco(); trocarDemo(); });
  fazeres.forEach((f, i) => $('button', f).addEventListener('click', () => {
    const h = pf.offsetHeight - raiz.clientHeight;
    if (h > 10) window.deslize.irPara(pf, -h * (i + .92) / fazeres.length);
  }));

  /* ---------- Barra de rolagem: trilho fino e a bolinha verde, que também dá para arrastar ---------- */
  if (comMouse) {
    const barra = document.createElement('div');
    barra.className = 'trilho'; barra.setAttribute('aria-hidden', 'true');
    barra.innerHTML = '<i class="trilho__linha"></i><span class="trilho__bola"><b></b><i class="ponto"></i></span>';
    document.body.append(barra);
    raiz.classList.add('com-trilho');
    const pega = $('.trilho__bola', barra), nome = $('b', barra), partes = $$('#menu a[href^="#"]').map((a) => [a, $(a.hash)]);
    let dif = null;
    const acertar = (y = scrollY, vh = innerHeight) => {
      barra.style.setProperty('--q', limitar(y / Math.max(1, window.deslize.fim())).toFixed(4));
      let atual = null;
      for (const [a, s] of partes) if (lugar(s).y - y <= vh * .4) atual = a;
      const txt = atual ? atual.textContent : 'Kauan Moacir';
      if (nome.textContent !== txt) nome.textContent = txt;
    };
    const levar = (e) => { const r = barra.getBoundingClientRect(), b = pega.offsetHeight; scrollTo(0, limitar((e.clientY - r.top - dif) / (r.height - b)) * window.deslize.fim()); };
    barra.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      const r = pega.getBoundingClientRect();
      dif = e.clientY >= r.top && e.clientY <= r.bottom ? e.clientY - r.top : r.height / 2;
      barra.setPointerCapture(e.pointerId); barra.classList.add('puxando'); levar(e);
    });
    barra.addEventListener('pointermove', (e) => { if (dif !== null) levar(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) barra.addEventListener(n, () => { dif = null; barra.classList.remove('puxando'); });
    addEventListener('desliza', ({ detail: d }) => acertar(d.y, d.vh)); acertar();
  }

  addEventListener('desliza', ({ detail: d }) => { levarBola(d.y); carregarTrajeto(d.y, d.vh); trocarDemo(d.y, d.vh); });
  levarBola(); carregarTrajeto(); trocarDemo();
  document.fonts?.ready.then(() => levarBola());
})();
