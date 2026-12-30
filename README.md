# PixelShelf

**A cozy pixel-art bookshelf for your reading life.** · **Uma estante de livros aconchegante em pixel art.**

A project by **Kyac** · Um projeto da **Kyac**

[English](#english) · [Português](#português)

![PixelShelf, Farm theme](docs/screenshots/farm.png)

| Dungeon theme · Tema Masmorra | Book card · Ficha do livro |
| --- | --- |
| ![Dungeon theme](docs/screenshots/dungeon.png) | ![Book card](docs/screenshots/book-detail.png) |

![Story images for Instagram](docs/screenshots/stories.png)

---

## English

### About

PixelShelf is a personal virtual bookshelf with the look of a cozy pixel-art game. You add the books you have read, are reading or want to read, with a photo of the cover, and they stand on a wooden shelf. You can rate them, write a comment, organize the shelf and share it as an Instagram story.

It is built with plain HTML, CSS and JavaScript: no framework, no build step, no server. Open `index.html` and it works.

### Features

- **Books:** add, edit and delete books with cover photo, title, author, genre, status (read, reading, want to read), a 0 to 5 star rating and a personal comment.
- **Shelf:** books stand on wooden shelves that adapt to the screen width. Click a book and its cover "flies" out of the shelf into a detail card.
- **Organize:** filter by status and genre, search by title or author (accent-insensitive), sort by recent, title, author or rating, or **drag books with the mouse** to create your own order.
- **Stats:** totals for each status and a game-style progress bar showing how much of the shelf you have read.
- **Profile:** profile photo, name and a favorite quote.
- **Themes:** *Farm* (light) and *Dungeon* (dark), with animated pixel-art scenes.
- **Share to stories:** generates a 1080×1920 image of the whole shelf or of a single book (cover, stars, status and comment), ready for Instagram.
- **Works offline:** everything is saved in the browser and survives page reloads.

### How to run

1. Download or clone the repository.
2. Open `index.html` in your browser.

That's it. No install, no server.

### How it works

| Topic | Decision |
| --- | --- |
| Storage | Books and profile in `localStorage`; images as `Blob`s in `IndexedDB` (localStorage only holds about 5 MB of text). Falls back to localStorage if IndexedDB is blocked. |
| Data layer | All reads and writes go through `storage.js`, and every function returns a Promise, so it can be swapped for a real backend (Supabase, Firebase) without touching the interface. |
| Rendering | A single `state` object; render functions rebuild each part of the screen from it. User text goes in with `textContent`, never `innerHTML`, which prevents XSS. |
| Images | Photos are resized on a canvas before saving (cover up to 600×900, JPEG), going from several MB to about 100 KB. |
| No modules | Classic `<script>` tags instead of ES modules, because browsers block modules when a page is opened from `file://`. |
| Story images | Drawn on a `<canvas>`. The sprites used there are embedded as base64, because images loaded from `file://` would "taint" the canvas and block the export. |
| Themes | Every color is a CSS variable; a theme only redefines those variables under `[data-theme]`. |
| Pixel look | Pixel borders made with four `box-shadow`s, sprite sheets animated with `steps()`, and `image-rendering: pixelated`. |
| Accessibility | Books are real buttons with `aria-label`, notifications use `aria-live`, focus is always visible and animations respect `prefers-reduced-motion`. |

### Project structure

```
index.html              page structure
style.css               all styles, including both themes
script.js               interface: shelf, filters, forms, drag and drop, themes
share.js                story images (canvas)
storage.js              data layer (localStorage + IndexedDB)
assets/fonts            Pixelify Sans and Nunito
assets/sprites          Farm theme sprites (Sprout Lands)
assets/sprites/dungeon  Dungeon theme sprites (DungeonTileset II)
docs/screenshots        images used in this README
```

### Roadmap

- [ ] Sync across devices with Supabase and user accounts
- [ ] Export and import a backup (JSON)
- [ ] Reading journal: quotes and reviews per book
- [ ] Yearly reading goal (books already store when they were finished)
- [ ] Reorder by keyboard and on touch screens
- [ ] Automated tests with Playwright

### Credits

- Farm theme sprites: [Sprout Lands - Basic Pack](https://cupnooble.itch.io/sprout-lands-asset-pack) by **Cup Nooble**. Free for **non-commercial** use; the asset pack itself may not be redistributed or resold; credit required. Not to be used for NFTs or AI training.
- Dungeon theme sprites: [16x16 DungeonTileset II](https://0x72.itch.io/dungeontileset-ii) by **0x72**, CC0 (public domain).
- Fonts: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) and [Nunito](https://fonts.google.com/specimen/Nunito), SIL Open Font License.
- Icons, logo, stars and clouds were drawn for this project.
- Developed by **Cayk Siqueira**, with AI as development support (VS Code and the Antigravity IDE). I defined the idea, the features and how each one should behave, guided the logic and design decisions, tested everything, fixed and adjusted the code, and keep evolving the project.

---

## Português

### Sobre

O PixelShelf é uma estante virtual pessoal com cara de joguinho aconchegante em pixel art. Você adiciona os livros que leu, está lendo ou quer ler, com a foto da capa, e eles ficam numa estante de madeira. Dá pra dar nota, escrever um comentário, organizar a estante e compartilhar no story do Instagram.

É feito com HTML, CSS e JavaScript puro: sem framework, sem build e sem servidor. É só abrir o `index.html`.

### Funcionalidades

- **Livros:** adicionar, editar e excluir livros com foto da capa, título, autor, gênero, status (lido, lendo, quero ler), nota de 0 a 5 estrelas e comentário pessoal.
- **Estante:** os livros ficam em prateleiras de madeira que se ajustam à largura da tela. Ao clicar num livro, a capa "sai voando" da estante até a ficha.
- **Organização:** filtro por status e gênero, busca por título ou autor (ignora acentos), ordenação por mais recentes, título, autor ou nota, ou **arrastando os livros com o mouse** pra montar a sua própria ordem.
- **Números:** total de cada status e uma barra de progresso estilo videogame mostrando quanto da estante já foi lido.
- **Perfil:** foto, nome e uma frase favorita.
- **Temas:** *Fazendinha* (claro) e *Masmorra* (escuro), com cenários animados em pixel art.
- **Compartilhar no story:** gera uma imagem 1080×1920 da estante inteira ou de um livro (capa, estrelas, status e comentário), pronta pro Instagram.
- **Funciona offline:** tudo fica salvo no navegador, mesmo recarregando a página.

### Como usar

1. Baixe ou clone o repositório.
2. Abra o `index.html` no navegador.

Pronto. Não precisa instalar nada nem rodar servidor.

### Como funciona

| Tema | Decisão |
| --- | --- |
| Armazenamento | Livros e perfil no `localStorage`; imagens como `Blob` no `IndexedDB` (o localStorage só guarda uns 5 MB de texto). Se o IndexedDB estiver bloqueado, usa o localStorage como plano B. |
| Camada de dados | Toda leitura e escrita passa pelo `storage.js`, e todas as funções retornam Promise. Dá pra trocar por um banco de verdade (Supabase, Firebase) sem mexer na interface. |
| Renderização | Um objeto `state` único; as funções de render redesenham cada parte da tela a partir dele. Texto do usuário entra com `textContent`, nunca `innerHTML`, o que evita XSS. |
| Imagens | As fotos são reduzidas num canvas antes de salvar (capa até 600×900, JPEG), de vários MB pra uns 100 KB. |
| Sem módulos | Tags `<script>` clássicas em vez de ES modules, porque o navegador bloqueia módulos quando a página é aberta por `file://`. |
| Imagens do story | Desenhadas num `<canvas>`. Os sprites usados ali ficam em base64 no código, porque imagens carregadas de `file://` "contaminam" o canvas e bloqueiam a exportação. |
| Temas | Toda cor é uma variável CSS; o tema só redefine essas variáveis em `[data-theme]`. |
| Visual pixel | Bordas pixeladas com quatro `box-shadow`, sprites animados com `steps()` e `image-rendering: pixelated`. |
| Acessibilidade | Os livros são botões de verdade com `aria-label`, os avisos usam `aria-live`, o foco é sempre visível e as animações respeitam `prefers-reduced-motion`. |

### Estrutura do projeto

```
index.html              estrutura da página
style.css               todo o visual, incluindo os dois temas
script.js               interface: estante, filtros, formulários, arrastar, temas
share.js                imagens pro story (canvas)
storage.js              camada de dados (localStorage + IndexedDB)
assets/fonts            Pixelify Sans e Nunito
assets/sprites          sprites do tema Fazendinha (Sprout Lands)
assets/sprites/dungeon  sprites do tema Masmorra (DungeonTileset II)
docs/screenshots        imagens usadas neste README
```

### Próximos passos

- [ ] Sincronizar entre aparelhos com Supabase e contas de usuário
- [ ] Exportar e importar backup (JSON)
- [ ] Diário de leitura: citações e resenhas por livro
- [ ] Meta de leitura do ano (os livros já guardam quando foram lidos)
- [ ] Reordenar pelo teclado e em telas de toque
- [ ] Testes automatizados com Playwright

### Créditos

- Sprites do tema Fazendinha: [Sprout Lands - Basic Pack](https://cupnooble.itch.io/sprout-lands-asset-pack), por **Cup Nooble**. Uso livre apenas em projetos **não comerciais**; o pacote em si não pode ser redistribuído nem revendido; crédito obrigatório. Não pode ser usado com NFTs nem para treinar IA.
- Sprites do tema Masmorra: [16x16 DungeonTileset II](https://0x72.itch.io/dungeontileset-ii), por **0x72**, CC0 (domínio público).
- Fontes: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) e [Nunito](https://fonts.google.com/specimen/Nunito), licença SIL Open Font License.
- Ícones, logo, estrelas e nuvens foram desenhados para este projeto.
- Desenvolvido por **Cayk Siqueira**, com IA como apoio no desenvolvimento (VS Code e IDE Antigravity). Defini a ideia, as funcionalidades e como cada uma deveria funcionar, conduzi as decisões de lógica e de design, testei tudo, corrigi e ajustei o código, e sigo evoluindo o projeto.
