# Kauan Moacir · Portfólio

Site pessoal de Kauan Moacir, desenvolvedor web e de automação com IA.
Mostra quem eu sou, as ferramentas que uso, os projetos publicados e como me contratar.

**No ar:** [moacirk.com.br](https://moacirk.com.br)

![Início do portfólio: o nome Kauan Moacir, a frase de apresentação e a foto](assets/preview.webp)

## O que tem no site

- **Início:** nome, apresentação e atalhos para os projetos e os serviços.
- **Sobre mim:** quem eu sou, formação, foco atual e minha trajetória.
- **De onde eu sou:** Solidão, no Sertão do Pajeú, em Pernambuco.
- **O que eu faço:** automações, soluções com IA, sites e sistemas, cada um com uma demonstração animada.
- **Ferramentas e linguagens:** trens que andam sozinhos (dá para arrastar, tocar e parar na alavanca) e a lista completa, com o uso de cada uma.
- **Projetos:** Fundo Mágico (gerador de fundos para páginas com o Google Gemini) e este portfólio.
- **Contato:** WhatsApp, Instagram, GitHub e LinkedIn.
- **Serviços (`/servicos/`):** planos, preços, dúvidas e pedido de orçamento pelo WhatsApp.

## Recursos

- Rolagem fluida, com inércia no computador; no celular vale a do próprio aparelho.
- Cenas 3D modeladas em código (three.js) e salvas como imagem, com as telas dos projetos nos aparelhos.
- Português e inglês, com a escolha salva no navegador.
- Acessível: navegação por teclado, textos alternativos e respeito a quem pede menos movimento no sistema (`prefers-reduced-motion`).
- Leve: HTML, CSS e JavaScript puros, sem frameworks e sem etapa de build. Imagens em WebP e vídeo que só carrega quando aparece na tela.

## Tecnologias

HTML, CSS e JavaScript. Fontes Bricolage Grotesque e Plus Jakarta Sans (Google Fonts). Hospedado no GitHub Pages com domínio próprio e HTTPS.

## Estrutura

```
index.html        estrutura e textos em português
style.css         visual e animações
deslize.js        rolagem fluida (também usado em /servicos/)
script.js         interações (menu, idioma, ferramentas, vídeo)
i18n.js           textos em inglês
assets/           fotos, cenas 3D, ícones, vídeo do Fundo Mágico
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
