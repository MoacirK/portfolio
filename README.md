# Kauan Moacir · Portfólio

Site pessoal de Kauan Moacir, desenvolvedor web e de automação com IA.
Mostra quem eu sou, as ferramentas que uso, os projetos publicados e como me contratar.

**No ar:** [moacirk.com.br](https://moacirk.com.br)

![Início do portfólio: o nome Kauan Moacir, a frase de apresentação e a foto](assets/preview.webp)

## O que tem no site

- **Início:** apresentação e atalhos para os projetos e o contato.
- **Ferramentas e linguagens:** faixas que andam na horizontal. O botão "Ver todas as ferramentas" leva cada peça até a lista completa, e ela volta para a faixa ao recolher.
- **Sobre mim:** quem eu sou, formação, foco atual e minha trajetória, numa linha do tempo que acompanha a rolagem.
- **Serviços:** o que eu ofereço e as etapas de um projeto, com pedido de orçamento direto pelo WhatsApp.
- **Onde eu atuo:** as áreas em que trabalho e o que estou construindo.
- **Projetos:**
  - **Fundo Mágico:** gerador de fundos para páginas com o Google Gemini. Tem vídeo de demonstração e o painel "Ver detalhes" com o que aprendi, a evolução do projeto, como ele funciona e os links para o site e o código.
  - **Portfólio pessoal:** este site.
- **Contato:** WhatsApp, Instagram, GitHub e LinkedIn.

## Recursos

- Tema escuro e claro e idioma português ou inglês, trocando na hora e com a escolha salva no navegador.
- Menu flutuante que encolhe longe do mouse e abre quando ele se aproxima.
- Fundo com luzes suaves em movimento e animações que acompanham a rolagem.
- Responsivo do celular a telas grandes.
- Entrada animada: o nome é digitado no centro da tela e desliza até o lugar dele (uma vez por visita).
- Clima de Natal de 1º de dezembro a 6 de janeiro: neve, gorro, meias, pisca-piscas e bolas penduradas, com um botão para desligar tudo. Para testar fora da época, abra o site com `?natal=1`.
- Música de Natal instrumental (Jingle Bells, domínio público) com arranjo próprio sintetizado em Web Audio e gravado em `assets/musica-natal.mp3` (gerador em `ferramentas/musica-natal.js`). Toca em loop e começa no primeiro clique, porque os navegadores bloqueiam som automático.
- Acessível: navegação por teclado, textos alternativos e rótulos para leitores de tela.
- Respeita quem pede menos movimento no sistema (`prefers-reduced-motion`).
- Leve: HTML, CSS e JavaScript puros, sem frameworks e sem etapa de build. Imagens em WebP e vídeo comprimido, que só toca quando aparece na tela.

## Tecnologias

HTML, CSS e JavaScript. Fonte Bricolage Grotesque (Google Fonts). Hospedado no GitHub Pages com domínio próprio e HTTPS.

## Estrutura

```
index.html        estrutura e textos em português
style.css         visual, temas e animações
script.js         interações (menu, idioma, tema, animações)
i18n.js           textos em inglês
assets/           fotos, ícones, vídeo do Fundo Mágico
CNAME             domínio próprio do GitHub Pages
```

## Rodar no computador

Não precisa instalar nada. Na pasta do projeto:

```bash
python3 -m http.server 8000
```

Depois é só abrir http://localhost:8000 no navegador.

## Publicação

Cada envio para a branch `main` atualiza o site pelo GitHub Pages. O domínio fica no arquivo `CNAME`.

## Contato

- WhatsApp: pelo botão no site
- LinkedIn: [kauanmoacir](https://www.linkedin.com/in/kauanmoacir)
- Instagram: [@moacirk_](https://www.instagram.com/moacirk_/)
- GitHub: [MoacirK](https://github.com/MoacirK)

© 2026 Kauan Moacir
