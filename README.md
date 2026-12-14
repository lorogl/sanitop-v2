# SANITOP

Loja fictícia de demonstração de produtos de limpeza (revenda Spartan e Mekal), feita como site estático em português (PT-BR). Não há backend, carrinho nem pagamento: o catálogo é lido de um JSON e o contato aponta para WhatsApp e e-mail.

## Stack

- HTML, CSS e JavaScript puros, sem build.
- [GSAP](https://gsap.com/) (com ScrollTrigger) e [Lenis](https://lenis.darkroom.engineering/) via CDN jsDelivr.
- Fontes Bricolage Grotesque e Hanken Grotesk via Google Fonts.
- Dados dos produtos em `data/products.json`, carregados com `fetch`.

## Estrutura

```
.
├─ index.html          # home
├─ catalogo.html       # catálogo com filtros
├─ produto.html        # detalhe do produto (?id=...)
├─ css/                # tokens, base, componentes e estilos por página
├─ js/                 # main, nav, home, catalog, product
├─ data/products.json  # catálogo
├─ assets/             # imagens: hero (SVG), lifestyle e produtos
├─ .nojekyll           # desativa o processamento Jekyll no GitHub Pages
└─ README.md
```

## Rodar localmente

O site precisa de um servidor HTTP: abrir os HTML direto do disco (`file://`) quebra o `fetch` de `data/products.json`.

```bash
# na raiz do projeto (a pasta que contém index.html)
npx serve .
# ou
python -m http.server 4173
```

Depois abra a URL indicada (ex.: `http://localhost:3000` ou `http://localhost:4173`).

## Publicar no GitHub Pages

1. Crie um repositório vazio no GitHub (sem README).
2. Na raiz do projeto:

```bash
git init -b main
git add .
git commit -m "Publica o site SANITOP"
git remote add origin https://github.com/USUARIO/REPO.git
git push -u origin main
```

3. No GitHub: **Settings → Pages → Build and deployment → Deploy from a branch**, escolha **main** e **/ (root)**.
4. O site fica em `https://USUARIO.github.io/REPO/` (o primeiro deploy pode levar alguns minutos).

O arquivo `.nojekyll` evita que o GitHub Pages processe o site com Jekyll. Todos os caminhos do projeto são relativos, então ele funciona em subpasta (`/REPO/`).

## Créditos e licenças

- Imagens de ambientação e SVGs do hero: [`assets/ASSETS.md`](assets/ASSETS.md) (Pexels, SVG Repo e Openclipart/CC0).
- Fotos dos produtos: [`assets/products/SOURCES.md`](assets/products/SOURCES.md) — imagens oficiais das marcas Mekal e Spartan obtidas nos sites/CDN indicados. As marcas e as imagens pertencem aos respectivos titulares; uso apenas ilustrativo nesta demonstração.
- Fontes e bibliotecas: Google Fonts (Bricolage Grotesque, Hanken Grotesk), GSAP e Lenis, sob suas próprias licenças.

SANITOP é uma loja fictícia, criada para demonstração de design e front-end.
