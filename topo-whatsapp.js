// Nas duas páginas: o topo some ao descer e volta quando a pessoa sobe meia tela,
// e o botão do WhatsApp fica no canto da tela.
(() => {
  const raiz = document.documentElement;
  const topo = document.querySelector('.topo, .painel');
  const estilo = document.createElement('style');
  estilo.textContent = `
.topo, .painel { transition: translate .4s cubic-bezier(.2, .8, .2, 1), transform .45s cubic-bezier(.2, .8, .2, 1), background-color .4s; }
.topo-escondido .topo, .topo-escondido .painel { translate: 0 calc(-100% - 2rem); }
.topo-escondido .musica-aviso { visibility: hidden; }
.zap-canto { position: fixed; right: max(1rem, env(safe-area-inset-right)); bottom: max(1rem, env(safe-area-inset-bottom)); z-index: 45; display: grid; place-items: center; width: 3.6rem; height: 3.6rem; border-radius: 50%; background: #25D366; color: #fff; box-shadow: 0 .6rem 1.6rem -.4rem rgb(0 0 0 / .6); transition: transform .3s cubic-bezier(.34, 1.4, .64, 1), opacity .3s; -webkit-tap-highlight-color: transparent; }
.zap-canto svg { width: 2.1rem; height: 2.1rem; fill: currentColor; }
.zap-canto.chama { animation: zap-pulso 1.44s ease-in-out; }
.zap-canto.chama svg { animation: zap-chama 1.44s ease-in-out; }
.zap-canto::before, .zap-canto::after { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: 50%; background: #25D366; opacity: 0; }
.zap-canto.chama::before, .zap-canto.chama::after { animation: zap-onda 1.2s ease-out; }
.zap-canto.chama::after { animation-delay: .4s; }
.zap-canto:hover, .zap-canto:hover svg { animation-play-state: paused; }
.zap-canto:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
.zap-canto.guardado { opacity: 0; transform: scale(.5); pointer-events: none; visibility: hidden; }
.zap-canto__texto { position: absolute; right: calc(100% + .7rem); padding: .5rem .85rem; border-radius: .8rem; background: #fff; color: #020817; font: 700 .9rem/1.2 "Plus Jakarta Sans", system-ui, sans-serif; white-space: nowrap; opacity: 0; transform: translateX(.5rem); pointer-events: none; transition: opacity .2s, transform .2s; }
.zap-canto:focus-visible .zap-canto__texto { opacity: 1; transform: none; }
@media (hover: hover) { .zap-canto:hover { transform: scale(1.08); } .zap-canto:hover .zap-canto__texto { opacity: 1; transform: none; } }
@media (min-width: 901px) { .zap-canto { right: 1.6rem; bottom: 1.6rem; } }
@keyframes zap-onda { from { opacity: .6; transform: scale(1); } to { opacity: 0; transform: scale(1.9); } }
@keyframes zap-pulso { 0%, 100% { scale: 1; } 21% { scale: 1.14; } 46% { scale: 1; } 67% { scale: 1.08; } }
@keyframes zap-chama { 0%, 17%, 100% { rotate: 0deg; } 29% { rotate: -16deg; } 46% { rotate: 14deg; } 63% { rotate: -11deg; } 79% { rotate: 7deg; } }
.role-mais { position: fixed; left: 50%; bottom: max(1.1rem, env(safe-area-inset-bottom)); z-index: 40; display: flex; align-items: center; gap: .45rem; padding: .5rem .8rem .5rem 1rem; border-radius: 9rem; background: rgb(1 11 36 / .88); color: #EEF5FD; box-shadow: 0 0 0 1px rgb(255 255 255 / .16), 0 .6rem 1.4rem -.6rem rgb(0 0 0 / .6); font: 600 .86rem/1.2 "Plus Jakarta Sans", system-ui, sans-serif; white-space: nowrap; pointer-events: none; opacity: 0; visibility: hidden; transform: translate(-50%, .8rem); transition: opacity .3s, transform .4s cubic-bezier(.2, .8, .2, 1), visibility .3s; }
.role-mais.aparece { opacity: 1; visibility: visible; transform: translate(-50%, 0); }
.role-mais svg { width: 1.05rem; height: 1.05rem; fill: none; stroke: #2DF240; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.role-mais.aparece svg { animation: role-seta 1.3s ease-in-out infinite; }
@keyframes role-seta { 0%, 100% { transform: translateY(-2px); } 50% { transform: translateY(3px); } }
@media (max-width: 420px) { .role-mais { left: calc(50% - 2.2rem); font-size: .78rem; padding: .45rem .65rem .45rem .8rem; } }
@media (prefers-reduced-motion: reduce) { .role-mais { transition: none; } .role-mais.aparece svg { animation: none; } }
@media (prefers-reduced-motion: reduce) { .topo, .painel, .zap-canto, .zap-canto__texto { transition: none; } .zap-canto.chama, .zap-canto.chama *, .zap-canto.chama::before, .zap-canto.chama::after { animation: none; } }`;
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
        aviso.firstChild.textContent = raiz.lang.startsWith('en') ? 'Keep scrolling to see more' : 'Continue rolando para ver mais';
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
  zap.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.15a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.69 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/></svg><span class="zap-canto__texto"></span>';
  const texto = zap.querySelector('.zap-canto__texto');
  const atualizar = () => {
    zap.href = contato.href;
    texto.textContent = raiz.lang.startsWith('en') ? 'Chat on WhatsApp' : 'Chamar no WhatsApp';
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
})();
