// O exemplo fica parado na página, para não atrapalhar a rolagem, e abre em uma janelinha para mexer.
(() => {
  const janelinha = document.getElementById('janelinha');
  if (!janelinha?.showModal) return; // navegador antigo: o exemplo funciona direto na página
  const raiz = document.documentElement;
  const lugar = janelinha.parentElement;
  const capa = janelinha.querySelector('.janelinha__capa');
  const miolo = janelinha.querySelector('[data-miolo]');

  const parado = (sim) => { capa.hidden = !sim; miolo.inert = sim; };

  function abrir() {
    lugar.style.height = `${lugar.offsetHeight}px`; // a página não pula enquanto o exemplo está fora dela
    const barra = innerWidth - raiz.clientWidth;
    raiz.style.overflow = 'hidden';
    document.body.style.paddingRight = barra ? `${barra}px` : '';
    parado(false);
    janelinha.showModal();
  }

  janelinha.addEventListener('close', () => {
    parado(true);
    lugar.style.height = raiz.style.overflow = document.body.style.paddingRight = '';
    capa.focus({ preventScroll: true });
  });
  capa.addEventListener('click', abrir);
  janelinha.querySelector('.janelinha__fechar').addEventListener('click', () => janelinha.close());
  // clicar fora também fecha
  let fora = false;
  janelinha.addEventListener('pointerdown', (e) => { fora = e.target === janelinha; });
  janelinha.addEventListener('click', (e) => { if (fora && e.target === janelinha) janelinha.close(); });
  // aberta, a roda do mouse não mexe na página de trás
  janelinha.addEventListener('wheel', (e) => { if (janelinha.open) e.stopPropagation(); }, { passive: true });

  // Esc com o cursor dentro da loja: fecha primeiro o que estiver aberto nela
  if (miolo.tagName === 'IFRAME') {
    const ouvir = () => {
      try {
        const doc = miolo.contentDocument;
        doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && janelinha.open && !doc.querySelector('dialog[open]')) janelinha.close(); }, true);
      } catch { /* sem acesso à loja, ficam o botão e o clique fora */ }
    };
    miolo.addEventListener('load', ouvir);
    if (miolo.contentDocument?.readyState === 'complete') ouvir();
  }
  parado(true);
})();
