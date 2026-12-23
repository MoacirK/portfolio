// Mostra a mesma loja no tamanho de um celular ou de um computador, sem perder a sacola.
(() => {
  const demo = document.getElementById('demo');
  const janela = demo.querySelector('.lv-janela');
  const quadro = janela.querySelector('iframe');
  const capa = document.getElementById('lv-capa');
  const botoes = [...demo.querySelectorAll('[data-ver]')];
  const toque = matchMedia('(pointer: coarse)').matches;

  // a loja sempre "pensa" que está numa tela de verdade; aqui ela só é reduzida para caber
  function ajustar() {
    const largura = janela.clientWidth;
    const altura = janela.clientHeight;
    const real = demo.dataset.modo === 'celular' ? Math.max(largura, 360) : Math.max(largura, largura < 600 ? 900 : 1280);
    const escala = largura / real;
    quadro.style.width = `${real}px`;
    quadro.style.height = `${Math.ceil(altura / escala)}px`;
    quadro.style.transform = escala === 1 ? '' : `scale(${escala})`;
  }

  function ver(modo) {
    demo.dataset.modo = modo;
    botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ver === modo)));
    ajustar();
  }

  botoes.forEach((b) => b.addEventListener('click', () => ver(b.dataset.ver)));
  new ResizeObserver(ajustar).observe(janela);
  ver(innerWidth >= 900 ? 'computador' : 'celular');

  if (toque) {
    capa.hidden = false;
    capa.addEventListener('click', () => { capa.hidden = true; });
    // saiu da loja: volta a capa, para o dedo não ficar preso nela depois
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) capa.hidden = false; }).observe(janela);
  }
})();
