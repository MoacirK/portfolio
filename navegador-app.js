// Aviso para quem abriu o site dentro do Instagram ou do Facebook:
// o navegador desses apps é mais lento, então sugere abrir no navegador do celular.
(() => {
  const ua = navigator.userAgent || '';
  const app = /Instagram/i.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Facebook' : null;
  if (!app) return;
  try { if (sessionStorage.getItem('aviso-app') === 'fechado') return; } catch {}

  const android = /Android/i.test(ua);
  const iphone = /iPhone|iPad|iPod/i.test(ua);
  const en = (document.documentElement.lang || '').startsWith('en');
  const nav = android ? 'Chrome' : iphone ? 'Safari' : (en ? 'your browser' : 'o navegador');
  const t = en ? {
    vixe: 'Oops...',
    titulo: `You opened this page inside ${app}`,
    texto: `${app}'s browser is slower. Open it in ${nav} for a smoother experience.`,
    abrir: `Open in ${nav}`, ficar: 'Continue here',
    dica: `If it didn't open, tap ⋯ at the top and choose "Open in external browser".`,
  } : {
    vixe: 'Vixe...',
    titulo: `Você entrou pelo ${app}`,
    texto: `O navegador do ${app} é mais lento. Abra no ${nav} para ter uma experiência melhor.`,
    abrir: `Abrir no ${nav}`, ficar: 'Continuar por aqui',
    dica: 'Se não abriu, toque nos três pontinhos ⋯ lá em cima e escolha "Abrir no navegador".',
  };

  const css = `
.aviso-app { position: fixed; inset: 0; z-index: 9999; display: grid; align-items: end; padding: 1rem; background: rgb(3 10 20 / .62); opacity: 0; transition: opacity .3s ease; font-family: "Plus Jakarta Sans", Manrope, system-ui, sans-serif; }
.aviso-app.aberto { opacity: 1; }
.aviso-app__caixa { width: min(100%, 26rem); margin: 0 auto; padding: 1.5rem 1.3rem 1.3rem; border: 1px solid rgb(255 255 255 / .14); border-radius: 1.4rem; background: #010B24; color: #EEF5FD; box-shadow: 0 1.5rem 3rem -1rem rgb(0 0 0 / .7); transform: translateY(110%); transition: transform .5s cubic-bezier(.34, 1.3, .64, 1); }
.aviso-app.aberto .aviso-app__caixa { transform: none; }
.aviso-app .aviso-app__vixe { margin: 0 0 .35rem; color: #2DF240; font-size: 1.9rem; font-weight: 800; line-height: 1.1; letter-spacing: -.02em; }
.aviso-app h2 { margin: 0 0 .45rem; font-size: 1.2rem; font-weight: 800; line-height: 1.25; letter-spacing: -.01em; color: #fff; }
.aviso-app p { margin: 0; color: #C2D3EB; font-size: .95rem; line-height: 1.5; }
.aviso-app__botoes { display: grid; gap: .6rem; margin-top: 1.2rem; }
.aviso-app__botoes a, .aviso-app__botoes button { display: flex; align-items: center; justify-content: center; min-height: 3.1rem; border-radius: 999px; font: inherit; font-size: 1rem; font-weight: 700; text-decoration: none; cursor: pointer; }
.aviso-app__abrir { background: #2DF240; color: #020817; border: 0; box-shadow: 0 .5rem 1.4rem -.5rem rgb(45 242 64 / .6); }
.aviso-app__ficar { background: transparent; color: #EEF5FD; border: 1px solid rgb(255 255 255 / .2); }
.aviso-app__dica { display: none; margin-top: .9rem !important; padding: .7rem .85rem; border-radius: .8rem; background: rgb(255 255 255 / .06); font-size: .86rem !important; }
.aviso-app__dica.visivel { display: block; }
@media (prefers-reduced-motion: reduce) { .aviso-app, .aviso-app__caixa { transition: none; } }`;

  const el = document.createElement('div');
  el.className = 'aviso-app';
  el.innerHTML = `<style>${css}</style>
<div class="aviso-app__caixa" role="dialog" aria-modal="true" aria-labelledby="aviso-app-titulo">
  <p class="aviso-app__vixe"></p>
  <h2 id="aviso-app-titulo"></h2>
  <p class="aviso-app__texto"></p>
  <div class="aviso-app__botoes">
    <a class="aviso-app__abrir" href="#"></a>
    <button class="aviso-app__ficar" type="button"></button>
  </div>
  <p class="aviso-app__dica"></p>
</div>`;
  el.querySelector('.aviso-app__vixe').textContent = t.vixe;
  el.querySelector('h2').textContent = t.titulo;
  el.querySelector('.aviso-app__texto').textContent = t.texto;
  el.querySelector('.aviso-app__ficar').textContent = t.ficar;
  el.querySelector('.aviso-app__dica').textContent = t.dica;
  const abrir = el.querySelector('.aviso-app__abrir');
  abrir.textContent = t.abrir;

  // Android: abre direto no Chrome. iPhone: abre no Safari (iOS 17 ou mais novo).
  const semEsquema = (location.host + location.pathname + location.search);
  if (android) abrir.href = `intent://${semEsquema}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(location.href)};end`;
  else if (iphone) abrir.href = `x-safari-https://${semEsquema}`;
  else abrir.href = location.href;
  abrir.target = '_blank';
  abrir.rel = 'noopener';
  // se o app bloquear, mostra como abrir pelo menu dele
  abrir.addEventListener('click', () => setTimeout(() => el.querySelector('.aviso-app__dica').classList.add('visivel'), 1500));

  const fechar = () => {
    try { sessionStorage.setItem('aviso-app', 'fechado'); } catch {}
    el.classList.remove('aberto');
    setTimeout(() => el.remove(), 400);
  };
  el.querySelector('.aviso-app__ficar').addEventListener('click', fechar);
  el.addEventListener('click', (e) => { if (e.target === el) fechar(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && el.isConnected) fechar(); });

  const mostrar = () => {
    if (document.documentElement.matches('.carregando, .saudando, .abre')) return setTimeout(mostrar, 400);
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('aberto')));
  };
  // espera a entrada do site terminar antes de aparecer
  if (document.readyState === 'complete') setTimeout(mostrar, 1800);
  else addEventListener('load', () => setTimeout(mostrar, 1800), { once: true });
})();
