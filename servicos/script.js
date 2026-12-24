const WHATSAPP_NUMBER = '5587996211083';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.documentElement.classList.add('js');
const { lugar } = window.deslize;

/* Topo: fundo ao rolar e menu do celular */
const topo = document.querySelector('.topo');
const menu = document.querySelector('#menu');
const menuBotao = document.querySelector('.menu-botao');

function atualizarTopo() {
  topo.classList.toggle('is-rolado', window.scrollY > 12);
}
atualizarTopo();
window.addEventListener('scroll', atualizarTopo, { passive: true });

function fecharMenu() {
  menu.classList.remove('is-aberto');
  menuBotao.setAttribute('aria-expanded', 'false');
  menuBotao.setAttribute('aria-label', 'Abrir menu');
}

// o menu nasce do botão: guarda onde o botão está em relação à caixa
function origemDoMenu() {
  const b = menuBotao.getBoundingClientRect();
  // a caixa está encolhida pela animação: mede pela posição sem transformação
  const pai = (menu.offsetParent || document.body).getBoundingClientRect();
  const left = pai.left + menu.offsetLeft;
  const top = pai.top + menu.offsetTop;
  menu.style.setProperty('--ox', `${Math.round(b.left + b.width / 2 - left)}px`);
  menu.style.setProperty('--oy', `${Math.round(b.top + b.height / 2 - top)}px`);
}
[...menu.querySelectorAll('a')].forEach((a, i) => a.style.setProperty('--i', i));

menuBotao.addEventListener('click', () => {
  origemDoMenu();
  const aberto = menu.classList.toggle('is-aberto');
  menuBotao.setAttribute('aria-expanded', String(aberto));
  menuBotao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
});
menu.addEventListener('click', (event) => { if (event.target.closest('a')) fecharMenu(); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('is-aberto')) {
    fecharMenu();
    menuBotao.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.topo')) fecharMenu();
});

/* Formulário de orçamento */
const quoteForm = document.querySelector('#quote-form');
const nameField = quoteForm.elements.namedItem('nome');
const planField = quoteForm.elements.namedItem('plano');
const profileField = quoteForm.elements.namedItem('perfil');
const projectField = quoteForm.elements.namedItem('projeto');

function goToQuote(plan) {
  if (plan && planField.querySelector(`option[value="${plan}"]`)) planField.value = plan;
  planField.setCustomValidity('');
  window.deslize.irPara(quoteForm, Math.max(88, (innerHeight - quoteForm.offsetHeight) / 2));
  if (window.matchMedia('(pointer: fine)').matches) nameField.focus({ preventScroll: true });
}

document.querySelectorAll('[data-plan]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goToQuote(link.dataset.plan);
  });
});

[nameField, planField, projectField].forEach((field) => {
  const clear = () => field.setCustomValidity('');
  field.addEventListener('input', clear);
  field.addEventListener('change', clear);
});

quoteForm.addEventListener('submit', (event) => {
  event.preventDefault();

  nameField.setCustomValidity(nameField.value.trim() ? '' : 'Diga como posso chamar você.');
  planField.setCustomValidity(planField.value ? '' : 'Escolha um serviço ou plano.');
  projectField.setCustomValidity(projectField.value.trim() ? '' : 'Conte um pouco sobre o projeto.');
  if (!quoteForm.reportValidity()) return;

  const profile = profileField.value.trim();
  const lines = [
    'Olá, Kauan! Vim pelo seu site de serviços.',
    '',
    `*Nome:* ${nameField.value.trim()}`,
    `*Interesse:* ${planField.selectedOptions[0].textContent.trim()}`,
  ];
  if (profile) lines.push(`*Negócio/Perfil:* ${profile}`);
  lines.push(`*Sobre o projeto:* ${projectField.value.trim()}`);

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  // Abre o WhatsApp em outra aba e mantém o site aberto; se o navegador bloquear, abre aqui mesmo
  const aba = window.open(url, '_blank');
  if (aba) aba.opener = null;
  else window.location.assign(url);
});

/* Mockups: quanto cada print pode rolar dentro da sua tela */
function medirMockups() {
  document.querySelectorAll('.mock__tela').forEach((tela) => {
    const img = tela.querySelector('img');
    if (!img.complete) { img.addEventListener('load', medirMockups, { once: true }); return; }
    img.style.setProperty('--deslocar', `${Math.max(0, img.offsetHeight - tela.clientHeight)}px`);
  });
}
medirMockups();
window.addEventListener('resize', medirMockups);

/* Interação com o mouse (só com mouse e sem pedido de menos movimento) */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reducedMotion.matches) {
  const raiz = document.documentElement;
  const luz = document.querySelector('.luz-fundo');
  const retrato = document.querySelector('.retrato');
  const fotoRetrato = retrato?.querySelector('.retrato__foto');
  let mouseX = window.innerWidth / 2; let mouseY = window.innerHeight / 3;
  let luzX = mouseX; let luzY = mouseY; let giro = 0; let alvoGiro = 0; let quadro = 0;

  // Luz do fundo e foto acompanham o mouse com suavidade
  function animar() {
    luzX += (mouseX - luzX) * 0.12;
    luzY += (mouseY - luzY) * 0.12;
    luz.style.transform = `translate3d(${luzX.toFixed(1)}px,${luzY.toFixed(1)}px,0)`;
    giro += (alvoGiro - giro) * 0.1;
    if (retrato) {
      // Mouse à direita inclina a foto para a direita; à esquerda, para a esquerda
      retrato.style.rotate = `${(giro * 4).toFixed(2)}deg`;
      retrato.style.translate = `${(giro * 10).toFixed(1)}px 0`;
      fotoRetrato.style.translate = `${(giro * 8).toFixed(1)}px 0`;
    }
    const parado = Math.abs(mouseX - luzX) + Math.abs(mouseY - luzY) < 0.5 && Math.abs(alvoGiro - giro) < 0.002;
    quadro = parado ? 0 : requestAnimationFrame(animar);
  }
  document.addEventListener('pointermove', (event) => {
    mouseX = event.clientX; mouseY = event.clientY;
    alvoGiro = (event.clientX / window.innerWidth - 0.5) * 2;
    luz.classList.add('is-ativa');
    if (!quadro) quadro = requestAnimationFrame(animar);
  }, { passive: true });
  raiz.addEventListener('pointerleave', () => { luz.classList.remove('is-ativa'); alvoGiro = 0; if (!quadro) quadro = requestAnimationFrame(animar); });

  // Cartões inclinam na direção do mouse
  document.querySelectorAll('.plano, .solucao, .projeto, .caso, .consultoria__cartao').forEach((cartao) => {
    const forca = cartao.matches('.caso, .consultoria__cartao') ? 3 : 6;
    cartao.classList.add('inclina');
    cartao.addEventListener('pointermove', (event) => {
      const caixa = cartao.getBoundingClientRect();
      const x = (event.clientX - caixa.left) / caixa.width - 0.5;
      const y = (event.clientY - caixa.top) / caixa.height - 0.5;
      cartao.classList.add('is-seguindo');
      cartao.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * forca).toFixed(2)}deg`;
    });
    cartao.addEventListener('pointerleave', () => {
      cartao.classList.remove('is-seguindo');
      cartao.style.rotate = '';
    });
  });
}

/* Como funciona: cada etapa surge conforme a página desce */
const etapas = document.querySelector('.etapas');
if (etapas && !reducedMotion.matches) {
  const itens = Array.from(etapas.children);
  let emLinha = false, ultima = null;
  etapas.classList.add('is-sequencia');
  function medirEtapas() { emLinha = getComputedStyle(etapas).gridTemplateColumns.split(' ').length >= itens.length; ultima = null; }
  function atualizarEtapas(y, altura) {
    const { y: topo, h } = lugar(etapas);
    // longe da tela o resultado não muda
    const longe = topo - y > altura * 1.3 ? 'antes' : topo + h < y - altura ? 'depois' : '';
    if (longe && longe === ultima) return;
    ultima = longe;
    let ativas = 0;
    itens.forEach((item, indice) => {
      // Em linha, cada etapa pede um pouco mais de rolagem que a anterior
      const limite = altura * 0.82 - (emLinha ? indice * altura * 0.13 : 0);
      const ativa = item.getBoundingClientRect().top < limite && ativas === indice;
      item.classList.toggle('is-ativa', ativa);
      if (ativa) ativas = indice + 1;
    });
    etapas.style.setProperty('--progresso', ativas <= 1 ? 0 : (ativas - 1) / (itens.length - 1));
  }
  addEventListener('resize', medirEtapas);
  medirEtapas();
  addEventListener('desliza', ({ detail: d }) => atualizarEtapas(d.y, d.vh));
}

/* Entrada suave das seções */
const revealItems = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  // cartões da mesma grade entram em cascata: 0, 100, 200 e 300 ms
  revealItems.forEach((el) => {
    const irmaos = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    if (irmaos.length > 1) el.style.setProperty('--atraso', `${Math.min(irmaos.indexOf(el), 3) * 100}ms`);
  });
  // entra ao aparecer e recolhe ao sair, para animar de novo na volta
  // Dois vigias: um mostra quando 15% do cartão entra; o outro só esconde quando ele
  // já saiu com folga da tela. Sem essa folga, o cartão escondido desce 32px, volta
  // a entrar, aparece, sobe, sai de novo... e fica piscando na borda da tela.
  const mostrar = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add('is-visible');
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
  const esconder = new IntersectionObserver((entries) => {
    for (const entry of entries) if (!entry.isIntersecting) entry.target.classList.remove('is-visible');
  }, { threshold: 0, rootMargin: '80px 0px 80px 0px' });
  revealItems.forEach((element) => { mostrar.observe(element); esconder.observe(element); });
} else {
  revealItems.forEach((element) => element.classList.add('is-visible'));
}
// Quem chega pelo teclado ou por um link de seção vê o conteúdo na hora.
document.addEventListener('focusin', (event) => event.target.closest('[data-reveal]')?.classList.add('is-visible'));

/* Barra de progresso de leitura */
const barraLeitura = document.getElementById('progresso');
addEventListener('desliza', ({ detail: d }) => { barraLeitura.style.transform = `scaleX(${d.fim > 0 ? d.y / d.fim : 0})`; });

/* Preços que sobem de 0 até o valor quando o cartão aparece */
const contadores = document.querySelectorAll('.conta');
const formatar = new Intl.NumberFormat('pt-BR').format;
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const animar = (el) => {
    const alvo = Number(el.dataset.alvo);
    const inicio = performance.now();
    cancelAnimationFrame(el._quadro);
    const passo = (agora) => {
      const progresso = Math.min(1, (agora - inicio) / 1400);
      const curva = 1 - Math.pow(1 - progresso, 4);
      el.textContent = formatar(Math.round(alvo * curva));
      if (progresso < 1) el._quadro = requestAnimationFrame(passo);
    };
    el._quadro = requestAnimationFrame(passo);
  };
  const obsContador = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) animar(entry.target);
      else { cancelAnimationFrame(entry.target._quadro); entry.target.textContent = '0'; }
    }
  }, { threshold: 0.15 });
  contadores.forEach((el) => obsContador.observe(el));
}

/* Luz que segue o cursor nos cartões */
document.querySelectorAll('.plano, .regra, .solucao, .inclui').forEach((cartao) => {
  cartao.classList.add('luz');
  cartao.addEventListener('mousemove', (e) => {
    const r = cartao.getBoundingClientRect();
    cartao.style.setProperty('--mouse-x', `${e.clientX - r.left}px`);
    cartao.style.setProperty('--mouse-y', `${e.clientY - r.top}px`);
  });
});

/* Feixe de luz desenhado conforme a rolagem pela seção de garantias */
(function () {
  const svg = document.getElementById('feixe-garantias');
  if (!svg) return;
  const caminho = svg.querySelector('path');
  const area = svg.parentElement;
  const total = caminho.getTotalLength();
  caminho.style.strokeDasharray = total;
  if (reducedMotion.matches) { caminho.style.strokeDashoffset = 0; return; }
  let antes = -1;
  addEventListener('desliza', ({ detail: { y, vh } }) => {
    const r = lugar(area), p = Math.min(1, Math.max(0, (vh - r.y + y) / (vh * 0.6 + r.h * 0.5)));
    if (p !== antes) caminho.style.strokeDashoffset = total * (1 - (antes = p));
  });
})();

/* Foto do topo: a cabeça começa na mesma altura do título */
(function () {
  const hero = document.querySelector('.hero');
  const titulo = document.getElementById('hero-titulo');
  if (!hero || !titulo) return;
  const posicionar = () => {
    const topo = Math.round(titulo.getBoundingClientRect().top - hero.getBoundingClientRect().top);
    hero.style.setProperty('--foto-topo', `${topo}px`);
    // se o começo for mais alto que a tela, ele só para quando o fim aparecer
    hero.style.setProperty('--folha-topo', `${Math.min(0, innerHeight - hero.offsetHeight)}px`);
    // onde a foto encontra o pé do topo: ali ela some aos poucos
    const visual = hero.querySelector('.hero__visual');
    const alto = visual ? visual.getBoundingClientRect().top - hero.getBoundingClientRect().top : topo;
    hero.style.setProperty('--foto-corte', `${Math.round(hero.offsetHeight - alto - 6)}px`);
  };
  posicionar();
  addEventListener('resize', posicionar);
  if (document.fonts) document.fonts.ready.then(posicionar);
})();

/* Aberta por um link de seção: espera um pouco no topo e desce suave até ela */
(function () {
  const alvoHash = window.secaoInicial;
  if (!alvoHash) return;
  let alvo = null;
  try { alvo = document.querySelector(alvoHash); } catch (erro) { return; }
  if (!alvo) return;
  window.scrollTo(0, 0);
  const descer = () => {
    window.deslize.irPara(alvo);
    history.replaceState(null, '', location.pathname + location.search + alvoHash);
  };
  // se a pessoa rolar sozinha durante a pausa, não puxa a página
  let cancelado = false;
  const cancelar = () => { cancelado = true; };
  addEventListener('wheel', cancelar, { once: true, passive: true });
  addEventListener('touchmove', cancelar, { once: true, passive: true });
  addEventListener('keydown', cancelar, { once: true });
  setTimeout(() => { if (!cancelado) descer(); }, 1600);
})();

/* Exemplos de site: passam sozinhos e param quando a pessoa escolhe um */
(function () {
  const caixa = document.getElementById('exemplos');
  if (!caixa) return;
  const fotos = [...caixa.querySelectorAll('img')], nomes = [...caixa.querySelectorAll('button')];
  let atual = 0, vez = 0, escolhido = matchMedia('(prefers-reduced-motion: reduce)').matches, naTela = false;
  function mostrar(n) {
    atual = n;
    fotos.forEach((f, i) => { f.loading = 'eager'; f.classList.toggle('is-atual', i === n); f.setAttribute('aria-hidden', i !== n); });
    nomes.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  }
  function ligar() {
    clearInterval(vez);
    if (naTela && !escolhido) vez = setInterval(() => mostrar((atual + 1) % fotos.length), 3200);
  }
  nomes.forEach((b, i) => b.addEventListener('click', () => { escolhido = true; ligar(); mostrar(i); }));
  new IntersectionObserver(([x]) => { naTela = x.isIntersecting; ligar(); }, { threshold: .4 }).observe(caixa);
  mostrar(0);
})();

/* Sistemas nos cartões: a planilha é preenchida, a conversa anda e as barras sobem enquanto aparecem na tela */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.sist').forEach((caixa) => {
    const itens = [...caixa.querySelectorAll('.sist--planilha li, .sist__conversa p, .sist__barras i')];
    const barras = caixa.classList.contains('sist--painel'), conversa = caixa.classList.contains('sist--chat');
    let n = 0, vez = 0;
    const pintar = () => itens.forEach((el, i) => { el.classList.toggle('falta', i >= n); el.classList.toggle('agora', i === n - 1 && n < itens.length); });
    const zerar = () => { n = conversa ? 1 : 0; pintar(); };
    function passo() {
      if (barras) { n = itens.length; pintar(); return; }
      if (n >= itens.length) { zerar(); vez = setTimeout(passo, 900); return; }
      n++; pintar();
      vez = setTimeout(passo, n >= itens.length ? 5000 : conversa ? 1500 : 1100);
    }
    zerar();
    new IntersectionObserver(([x]) => { clearTimeout(vez); if (x.isIntersecting) vez = setTimeout(passo, 500); else zerar(); }, { threshold: .3 }).observe(caixa);
  });
})();

/* Animações sem fim descansam quando saem da tela ou quando a folha seguinte cobre o começo */
(function () {
  const vigia = new IntersectionObserver((l) => l.forEach((x) => x.target.classList.toggle('parado', !x.isIntersecting)), { rootMargin: '60px' });
  document.querySelectorAll('.mock, .borda-luz').forEach((el) => vigia.observe(el));
  const hero = document.querySelector('.hero'), folha = document.getElementById('clientes');
  addEventListener('desliza', ({ detail: { y } }) => hero.classList.toggle('parado', y >= lugar(folha).y));
})();

/* Dúvidas: a caixa abre e fecha suave; um novo toque no meio do caminho inverte dali mesmo */
if (!reducedMotion.matches) document.querySelectorAll('details').forEach((caixa) => {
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
    const tempo = { duration: abrir ? 420 : 320, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' };
    caixa.style.overflow = 'hidden';
    const desta = anima = [
      caixa.animate({ height: [`${de}px`, `${ate}px`] }, tempo),
      resposta.animate({ opacity: [visivel, abrir ? 1 : 0], transform: abrir ? ['translateY(-.6rem)', 'none'] : ['none', 'translateY(-.6rem)'] }, tempo),
    ];
    desta[0].onfinish = () => {
      if (!abrir) caixa.open = false;
      caixa.classList.remove('fechando'); caixa.style.overflow = '';
      desta.forEach((a) => a.cancel()); anima = null;
    };
  });
});
