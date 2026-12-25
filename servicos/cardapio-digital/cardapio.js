// Cardápio de exemplo: monta o pedido e mostra como ele chega no WhatsApp. Nada é enviado.
(() => {
  const id = (n) => document.getElementById(n);
  const itens = [...document.querySelectorAll('.cd-item')];
  const telas = { cardapio: id('demo-cardapio'), pedido: id('demo-pedido'), conversa: id('demo-conversa') };
  const lista = id('demo-lista');
  const abas = [...document.querySelectorAll('.cd-abas button')];
  const grupos = [...document.querySelectorAll('.cd-grupo')];
  const botao = id('demo-botao');
  const mensagem = id('demo-mensagem');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAXA = 5;
  const MAPA = 'maps.google.com/?q=-8.0631,-34.8711'; // ponto de exemplo: a página não pede a localização de ninguém
  const endereco = id('demo-endereco');
  const local = id('demo-local');
  const erro = id('demo-erro');
  const comLocal = () => local.getAttribute('aria-pressed') === 'true';
  let tela = 'cardapio';

  const qtd = (item) => Number(item.querySelector('output').textContent);
  const reais = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
  const escolhidos = () => itens.filter(qtd);
  const subtotal = () => escolhidos().reduce((s, i) => s + qtd(i) * Number(i.dataset.preco), 0);
  const marcado = (nome) => document.querySelector(`input[name="${nome}"]:checked`).value;
  const taxa = () => (marcado('demo-entrega') === 'Entrega' ? TAXA : 0);

  function linha(nome, valor) {
    const div = document.createElement('div');
    const dt = document.createElement('dt'); dt.textContent = nome;
    const dd = document.createElement('dd'); dd.textContent = valor;
    div.append(dt, dd);
    return div;
  }

  function atualizar() {
    const s = subtotal();
    const n = escolhidos().reduce((t, i) => t + qtd(i), 0);
    botao.disabled = !s;
    if (tela === 'cardapio') botao.textContent = s ? `Ver pedido (${n}) · ${reais(s)}` : 'Escolha um item';
    if (tela === 'pedido') {
      id('demo-onde').hidden = !taxa();
      botao.textContent = `Enviar no WhatsApp · ${reais(s + taxa())}`;
      id('demo-soma').replaceChildren(linha('Itens', reais(s)), linha(taxa() ? 'Taxa de entrega' : 'Retirada no balcão', taxa() ? reais(taxa()) : 'Grátis'), linha('Total', reais(s + taxa())));
    }
    if (tela === 'conversa') botao.textContent = 'Fazer outro pedido';
  }

  function abrir(nova) {
    tela = nova;
    Object.entries(telas).forEach(([n, el]) => { el.hidden = n !== nova; });
    atualizar();
  }

  function mudar(item, n) {
    item.querySelector('output').textContent = n;
    item.querySelector('output').hidden = n === 0;
    item.querySelector('[data-soma="-1"]').hidden = n === 0;
  }

  itens.forEach((item) => item.addEventListener('click', (e) => {
    const b = e.target.closest('[data-soma]');
    if (!b) return;
    const n = Math.min(20, Math.max(0, qtd(item) + Number(b.dataset.soma)));
    mudar(item, n);
    if (n === 0) item.querySelector('[data-soma="1"]').focus({ preventScroll: true });
    atualizar();
  }));

  // categorias: tocar leva até elas, e rolar a lista marca a que está na tela
  const marcarAba = (nome) => abas.forEach((a) => {
    const atual = a.dataset.ir === nome;
    if (atual === (a.getAttribute('aria-current') === 'true')) return;
    a.setAttribute('aria-current', String(atual));
    if (atual) a.parentElement.scrollTo({ left: a.offsetLeft - 60, behavior: calmo ? 'auto' : 'smooth' });
  });
  let indo = 0;
  abas.forEach((a) => a.addEventListener('click', () => {
    clearTimeout(indo);
    indo = setTimeout(() => { indo = 0; }, 700);
    lista.scrollTo({ top: grupos.find((g) => g.dataset.grupo === a.dataset.ir).offsetTop, behavior: calmo ? 'auto' : 'smooth' });
    marcarAba(a.dataset.ir);
  }));
  lista.addEventListener('scroll', () => {
    if (indo) return;
    const noFim = lista.scrollTop + lista.clientHeight >= lista.scrollHeight - 4;
    const atual = noFim ? grupos.at(-1) : grupos.filter((g) => g.offsetTop <= lista.scrollTop + 60).at(-1);
    if (atual) marcarAba(atual.dataset.grupo);
  }, { passive: true });

  document.querySelectorAll('.cd-opcoes input').forEach((i) => i.addEventListener('change', atualizar));
  function marcarLocal(sim) {
    local.setAttribute('aria-pressed', String(sim));
    local.querySelector('span').textContent = sim ? 'Localização incluída' : 'Mandar minha localização';
    erro.textContent = '';
  }
  local.addEventListener('click', () => marcarLocal(!comLocal()));
  endereco.addEventListener('input', () => { erro.textContent = ''; });
  endereco.addEventListener('keydown', (e) => { if (e.key === 'Enter') botao.click(); });
  id('demo-voltar').addEventListener('click', () => abrir('cardapio'));
  id('demo-obs').addEventListener('keydown', (e) => { if (e.key === 'Enter') botao.click(); });

  botao.addEventListener('click', () => {
    if (tela === 'cardapio') {
      id('demo-resumo').replaceChildren(...escolhidos().map((i) => {
        const li = document.createElement('li');
        const nome = document.createElement('span'); nome.textContent = `${qtd(i)}x ${i.dataset.nome}`;
        const valor = document.createElement('b'); valor.textContent = reais(qtd(i) * Number(i.dataset.preco));
        li.append(i.querySelector('img').cloneNode(), nome, valor);
        return li;
      }));
      abrir('pedido');
      id('demo-pedido-titulo').focus({ preventScroll: true });
    } else if (tela === 'pedido') {
      const rua = endereco.value.trim();
      if (taxa() && !rua && !comLocal()) {
        erro.textContent = 'Escreva o endereço ou mande a localização.';
        endereco.focus();
        return;
      }
      const obs = id('demo-obs').value.trim();
      const linhas = escolhidos().map((i) => `${qtd(i)}x ${i.dataset.nome}: ${reais(qtd(i) * Number(i.dataset.preco))}`);
      mensagem.textContent = [
        'Olá! Quero fazer um pedido:', '', ...linhas,
        ...(taxa() ? [`Taxa de entrega: ${reais(taxa())}`] : []),
        '', `Total: ${reais(subtotal() + taxa())}`, `Receber: ${marcado('demo-entrega')}`,
        ...(taxa() && rua ? [`Endereço: ${rua}`] : []), ...(taxa() && comLocal() ? [`Localização: ${MAPA}`] : []),
        `Pagamento: ${marcado('demo-pagamento')}`,
        ...(obs ? [`Observação: ${obs}`] : []),
      ].join('\n');
      abrir('conversa');
      mensagem.focus({ preventScroll: true });
    } else {
      itens.forEach((i) => mudar(i, 0));
      id('demo-obs').value = '';
      endereco.value = '';
      marcarLocal(false);
      abrir('cardapio');
      lista.scrollTop = 0;
      marcarAba('lanches');
    }
  });
})();

// Orçamento: as respostas viram a mensagem do WhatsApp. O valor sou eu que passo.
(() => {
  const form = document.getElementById('orca');
  const enviar = document.getElementById('orca-enviar');
  const montar = () => {
    const r = new FormData(form);
    const texto = ['Olá, Kauan! Quero um orçamento de cardápio digital.', '', `Itens no cardápio: ${r.get('itens')}`, `Fotos dos pratos: ${r.get('fotos')}`, `Pedidos: ${r.get('entrega')}`].join('\n');
    enviar.href = `https://wa.me/5587996211083?text=${encodeURIComponent(texto)}`;
  };
  form.addEventListener('change', montar);
  form.addEventListener('submit', (e) => e.preventDefault());
  montar();
})();
