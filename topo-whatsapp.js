// Nas duas páginas: o topo some ao descer e volta quando a pessoa sobe meia tela,
// e o botão "Fale comigo" (WhatsApp) fica no canto da tela.
(() => {
  const raiz = document.documentElement;
  const topo = document.querySelector('.topo, .painel');
  const estilo = document.createElement('style');
  estilo.textContent = `
.topo, .painel { transition: translate .4s cubic-bezier(.2, .8, .2, 1), transform .45s cubic-bezier(.2, .8, .2, 1), background-color .4s; }
.topo-escondido .topo, .topo-escondido .painel { translate: 0 calc(-100% - 2rem); }
.topo-escondido .musica-aviso { visibility: hidden; }
.zap-canto { position: fixed; right: max(1.5rem, env(safe-area-inset-right)); bottom: max(1rem, env(safe-area-inset-bottom)); z-index: 45; display: grid; place-items: center; min-height: 3rem; padding: 0 1.3rem; border-radius: 9rem; background: #25D366; color: #020817; font: 700 1rem/1.2 "Plus Jakarta Sans", system-ui, sans-serif; text-decoration: none; white-space: nowrap; box-shadow: 0 .6rem 1.6rem -.4rem rgb(0 0 0 / .6); transition: transform .3s cubic-bezier(.34, 1.4, .64, 1), opacity .3s; -webkit-tap-highlight-color: transparent; }
.zap-canto.chama { animation: zap-pulso 1.44s ease-in-out; }
.zap-canto::before, .zap-canto::after { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; background: #25D366; opacity: 0; }
.zap-canto.chama::before, .zap-canto.chama::after { animation: zap-onda 1.2s ease-out; }
.zap-canto.chama::after { animation-delay: .4s; }
.zap-canto:hover { animation-play-state: paused; }
.zap-canto:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
.zap-canto.guardado { opacity: 0; transform: scale(.5); pointer-events: none; visibility: hidden; }
@media (hover: hover) { .zap-canto:hover { transform: scale(1.08); } }
@media (min-width: 901px) { .zap-canto { right: clamp(1.25rem, 3.4vw, 3.5rem); bottom: 1.6rem; min-height: 3.2rem; padding-inline: 1.5rem; } }
@keyframes zap-onda { from { opacity: .75; transform: scale(1); } to { opacity: 0; transform: scale(1.35, 1.9); } }
@keyframes zap-pulso { 0%, 100% { scale: 1; } 21% { scale: 1.13; } 46% { scale: 1; } 67% { scale: 1.07; } }
.role-mais { position: fixed; left: 50%; bottom: max(1.1rem, env(safe-area-inset-bottom)); z-index: 40; display: flex; align-items: center; gap: .45rem; padding: .5rem .8rem .5rem 1rem; border-radius: 9rem; background: rgb(1 11 36 / .88); color: #EEF5FD; box-shadow: 0 0 0 1px rgb(255 255 255 / .16), 0 .6rem 1.4rem -.6rem rgb(0 0 0 / .6); font: 600 .86rem/1.2 "Plus Jakarta Sans", system-ui, sans-serif; white-space: nowrap; pointer-events: none; opacity: 0; visibility: hidden; transform: translate(-50%, .8rem); transition: opacity .3s, transform .4s cubic-bezier(.2, .8, .2, 1), visibility .3s; }
.role-mais.aparece { opacity: 1; visibility: visible; transform: translate(-50%, 0); }
.role-mais svg { width: 1.05rem; height: 1.05rem; fill: none; stroke: #2DF240; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.role-mais.aparece svg { animation: role-seta 1.3s ease-in-out infinite; }
@keyframes role-seta { 0%, 100% { transform: translateY(-2px); } 50% { transform: translateY(3px); } }
@media (max-width: 1150px) { .role-mais { left: 65%; } }
@media (max-width: 350px) { .role-mais { display: none; } }
@media (max-width: 600px) { .role-mais, .role-mais.aparece { left: 1rem; font-size: .78rem; padding: .45rem .65rem .45rem .8rem; } .role-mais { transform: translateY(.8rem); } .role-mais.aparece { transform: none; } }`;
  document.head.appendChild(estilo);

  /* ---------- Topo ---------- */
  if (topo) {
    // escondido, guarda o ponto mais baixo; à mostra, guarda o mais alto
    let marco = scrollY;
    const limite = window.deslize?.fim ?? (() => raiz.scrollHeight - innerHeight);
    const mostrar = () => raiz.classList.remove('topo-escondido');
    addEventListener('scroll', () => {
      topo.classList.toggle('is-rolado', scrollY > 12);
      // sem passar dos limites: no iPhone a página "estica" no começo e no fim
      const y = Math.max(0, Math.min(scrollY, limite()));
      if (y < 80 || topo.querySelector('.menu.is-aberto')) { mostrar(); marco = y; return; }
      const escondido = raiz.classList.contains('topo-escondido');
      marco = escondido ? Math.max(marco, y) : Math.min(marco, y);
      if (escondido && marco - y > innerHeight * .5) { mostrar(); marco = y; }
      else if (!escondido && y - marco > innerHeight * .26) { raiz.classList.add('topo-escondido'); marco = y; }
    }, { passive: true });
    // quem navega pelo teclado precisa ver o menu
    topo.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) mostrar(); });
  }

  /* ---------- "Continue rolando para ver mais": aparece depois de 2 segundos parado ---------- */
  if (window.deslize && document.querySelector('.folhas')) {
    const aviso = document.createElement('p');
    aviso.className = 'role-mais';
    aviso.setAttribute('aria-hidden', 'true');
    aviso.innerHTML = '<span></span><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
    document.body.appendChild(aviso);
    let espera = 0;
    // não aparece no fim da página, na abertura, com o menu aberto nem enquanto a pessoa escreve
    const cabe = () => deslize.fim() - scrollY > innerHeight * .5 && !raiz.matches('.abre, .carregando, .saudando')
      && !document.querySelector('.menu.is-aberto, #menu.is-aberto, .aviso-app') && !document.activeElement.matches('input, select, textarea');
    const contar = () => {
      clearTimeout(espera);
      aviso.classList.remove('aparece');
      espera = setTimeout(() => {
        if (!cabe()) return contar();
        aviso.firstChild.textContent = innerWidth <= 1150 // em telas menores divide a linha com os botões e o "Fale comigo"
          ? (raiz.lang.startsWith('en') ? 'Keep scrolling' : 'Role para ver mais')
          : (raiz.lang.startsWith('en') ? 'Keep scrolling to see more' : 'Continue rolando para ver mais');
        aviso.classList.add('aparece');
      }, 2000);
    };
    for (const n of ['scroll', 'click', 'focusin']) addEventListener(n, contar, { passive: true });
    contar();
  }

  /* ---------- WhatsApp ---------- */
  // usa o link de contato que a página já tem (mesmo número e mesma mensagem)
  const contato = document.querySelector('a[data-whatsapp], .direto a[href*="wa.me"]');
  if (!contato) return;
  const zap = document.createElement('a');
  zap.className = 'zap-canto';
  zap.target = '_blank';
  zap.rel = 'noopener';
  const atualizar = () => {
    zap.href = contato.href;
    const en = raiz.lang.startsWith('en');
    zap.textContent = en ? 'Talk to me' : 'Fale comigo';
    zap.setAttribute('aria-label', en ? 'Talk to me on WhatsApp' : 'Fale comigo no WhatsApp');
  };
  atualizar();
  // ao trocar o idioma, a mensagem e o texto do botão mudam junto
  new MutationObserver(atualizar).observe(contato, { attributes: true, attributeFilter: ['href'] });
  new MutationObserver(atualizar).observe(raiz, { attributes: true, attributeFilter: ['lang'] });
  document.body.appendChild(zap);
  // chama de 6 em 6 segundos; entre uma e outra não gasta nada
  const chamar = () => { if (document.hidden || zap.matches(':hover')) return; zap.classList.add('chama'); setTimeout(() => zap.classList.remove('chama'), 1700); };
  setTimeout(chamar, 1000); setInterval(chamar, 6000);

  // no formulário e no contato já existe botão de WhatsApp: some para não cobrir nada
  const cobrindo = new Set();
  const sairDaFrente = (alvo, opcoes) => alvo && new IntersectionObserver(([e]) => {
    cobrindo[e.isIntersecting ? 'add' : 'delete'](alvo);
    zap.classList.toggle('guardado', cobrindo.size > 0);
  }, opcoes).observe(alvo);
  sairDaFrente(document.querySelector('#quote-form') || contato);
  // e também quando o "Ver portfólio" passa pelo canto de baixo da tela
  sairDaFrente(document.querySelector('.retrato__selo'), { rootMargin: '-84% 0px 0px -70%' });
  // ou quando os botões do começo ficam embaixo dele, em telas pequenas
  sairDaFrente(document.querySelector('.hero .acoes, .hero__acoes'), { rootMargin: '-86% 0px 0px -72%' });
})();
