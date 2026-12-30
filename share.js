// Gera as imagens pra compartilhar no story (1080x1920).
// Desenha tudo num <canvas>: cenário do tema (fazendinha ou masmorra), estante ou ficha do livro.
// Usa SPRITES, CLOTH_COLORS, STATUS_LABEL e hashText do script.js.

const STORY_W = 1080;
const STORY_H = 1920;

// cores de cada tema
const STORY_THEMES = {};
STORY_THEMES.farm = {
  line: '#754C60',
  ink: '#4E3B42',
  soft: '#6B5550',
  paper: '#FBF6E6',
  bg: '#F3E5C2',
  grid: '#EAD7AE',
  wood: '#C49A6C',
  woodLight: '#DCB98A',
  woodLighter: '#E8CFA6',
  woodDark: '#AA7959',
  woodDarker: '#90625D',
  sky: '#99C5DE',
  skyMid: '#A9D0E2',
  skyLight: '#CBE0DE',
  grass: '#C0D470',
  grassDark: '#78A158',
  yellowLight: '#F7EBAA',
  shadow: 'rgba(78, 59, 66, 0.3)',
  onWood: '#FBF6E6',
  plankTop: '#E8CFA6',
  starOff: '#E9DCC4',
  titleShadow: '#FBF6E6',
  status: { read: '#78A158', reading: '#D79E61', want: '#BD757E' },
  tint: { read: '#E8EEAA', reading: '#F7EBAA', want: '#F3D8C5' },
};
STORY_THEMES.dungeon = {
  line: '#0C090E',
  ink: '#F1E6D2',
  soft: '#C4B4A3',
  paper: '#2F2735',
  bg: '#1F1A24',
  grid: '#28212E',
  wood: '#5E4034',
  woodLight: '#7A5440',
  woodLighter: '#3A2E3E',
  woodDark: '#46302A',
  woodDarker: '#2A1D1A',
  yellowLight: '#3A301F',
  shadow: 'rgba(0, 0, 0, 0.45)',
  onWood: '#F6EBD6',
  plankTop: '#9A6A4C',
  starOff: '#4A3F4E',
  titleShadow: '#0C090E',
  status: { read: '#6FB070', reading: '#E0A044', want: '#D97A8C' },
  tint: { read: '#273526', reading: '#3A301F', want: '#3B2530' },
};
let STORY_COLORS = STORY_THEMES.farm;
let STORY_THEME = 'farm';

// ---------- Imagens prontas ----------

async function createShelfStory(books, profile, images) {
  const { canvas, ctx } = await startStory();
  const firstName = profile.name.split(' ')[0];
  let x = 80;

  // cabeçalho: avatar + nome
  const avatarUrl = images[profile.avatarId];
  if (avatarUrl) {
    const avatar = await loadStoryImage(avatarUrl);
    pixelBox(ctx, 80, 470, 130, 130, STORY_COLORS.paper);
    drawImageCover(ctx, avatar, 80, 470, 130, 130);
    x = 250;
  }
  ctx.fillStyle = STORY_COLORS.ink;
  ctx.font = '700 66px "Pixelify Sans"';
  ctx.fillText(firstName ? `Estante de ${firstName}` : 'Minha estante', x, 530, STORY_W - x - 60);

  const count = (status) => books.filter((b) => b.status === status).length;
  ctx.fillStyle = STORY_COLORS.soft;
  ctx.font = '700 32px Nunito';
  ctx.fillText(
    `${books.length} ${books.length === 1 ? 'livro' : 'livros'} · ${count('read')} lidos · ${count('reading')} lendo · ${count('want')} quero ler`,
    x, 585, STORY_W - x - 60
  );

  // estante de madeira: até 12 livros (4 por prateleira)
  const box = { x: 60, y: 660, w: 960, h: 1040 };
  pixelBox(ctx, box.x, box.y, box.w, box.h, STORY_COLORS.wood, 6, 14);
  const inner = { x: box.x + 24, y: box.y + 24, w: box.w - 48, h: box.h - 48 };
  ctx.fillStyle = STORY_COLORS.woodDarker;
  ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
  ctx.fillStyle = 'rgba(78, 59, 66, 0.25)';
  for (let px = inner.x + 60; px < inner.x + inner.w; px += 64) ctx.fillRect(px, inner.y, 4, inner.h);

  const perRow = 4;
  const bookW = 180;
  const bookH = 270;
  const gap = 36;
  const startX = inner.x + (inner.w - (perRow * bookW + (perRow - 1) * gap)) / 2;
  const shown = books.length > 12 ? books.slice(0, 11) : books.slice(0, 12);

  for (let row = 0; row < 3; row++) {
    const shelfY = inner.y + 36 + row * 330;
    const rowBooks = shown.slice(row * perRow, row * perRow + perRow);
    for (const [i, book] of rowBooks.entries()) {
      await drawBookFace(ctx, book, images, startX + i * (bookW + gap), shelfY, bookW, bookH);
    }
    // "+N livros" no último espaço quando não cabe tudo
    if (row === 2 && books.length > 12) {
      const bx = startX + 3 * (bookW + gap);
      pixelBox(ctx, bx, shelfY, bookW, bookH, STORY_COLORS.paper);
      ctx.fillStyle = STORY_COLORS.ink;
      ctx.textAlign = 'center';
      ctx.font = '700 54px "Pixelify Sans"';
      ctx.fillText(`+${books.length - 11}`, bx + bookW / 2, shelfY + bookH / 2);
      ctx.font = '700 28px Nunito';
      ctx.fillText('livros', bx + bookW / 2, shelfY + bookH / 2 + 44);
      ctx.textAlign = 'left';
    }
    drawPlank(ctx, inner.x, shelfY + bookH, inner.w);
    // fitinhas por cima da tábua, como na página
    rowBooks.forEach((book, i) => {
      drawRibbon(ctx, startX + i * (bookW + gap) + bookW - 48, shelfY + bookH - 6, STORY_COLORS.status[book.status]);
    });
  }

  return canvasToBlob(canvas);
}

async function createBookStory(book, images) {
  const { canvas, ctx } = await startStory();
  const center = STORY_W / 2;

  // capa grande
  const coverW = 440;
  const coverH = 660;
  await drawBookFace(ctx, book, images, center - coverW / 2, 470, coverW, coverH, 18);
  let y = 470 + coverH + 70;

  // estrelas
  const starScale = 8;
  const starsW = 5 * 9 * starScale + 4 * 16;
  for (let i = 0; i < 5; i++) {
    const fill = i < book.rating ? null : { y: STORY_COLORS.starOff };
    drawPixelArt(ctx, 'star', center - starsW / 2 + i * (9 * starScale + 16), y, starScale, fill || {});
  }
  y += 8 * starScale + 70;

  // título e autor
  ctx.textAlign = 'center';
  ctx.fillStyle = STORY_COLORS.ink;
  ctx.font = '800 58px Nunito';
  for (const line of wrapText(ctx, book.title, 900, 2)) {
    ctx.fillText(line, center, y);
    y += 68;
  }
  ctx.fillStyle = STORY_COLORS.soft;
  ctx.font = '700 38px Nunito';
  ctx.fillText(book.author, center, y, 900);
  y += 40;

  // status
  ctx.font = '700 32px "Pixelify Sans"';
  const label = STATUS_LABEL[book.status];
  const pillW = ctx.measureText(label).width + 56;
  pixelBox(ctx, center - pillW / 2, y, pillW, 56, STORY_COLORS.tint[book.status]);
  ctx.fillStyle = STORY_COLORS.ink;
  ctx.fillText(label, center, y + 39);
  y += 56 + 46;

  // comentário num bilhetinho
  if (book.notes) {
    ctx.font = '600 34px Nunito';
    const lines = wrapText(ctx, `“${book.notes.replace(/\s*\n\s*/g, ' ')}”`, 820, 4);
    const noteH = lines.length * 46 + 44;
    pixelBox(ctx, 110, y, 860, noteH, STORY_COLORS.yellowLight);
    ctx.fillStyle = STORY_COLORS.ink;
    lines.forEach((line, i) => ctx.fillText(line, center, y + 56 + i * 46));
  }
  ctx.textAlign = 'left';

  return canvasToBlob(canvas);
}

// ---------- Partes comuns ----------

async function startStory() {
  STORY_THEME = document.documentElement.dataset.theme === 'dungeon' ? 'dungeon' : 'farm';
  STORY_COLORS = STORY_THEMES[STORY_THEME];
  // garante que as fontes já carregaram antes de desenhar texto
  await Promise.all([
    document.fonts.load('700 40px "Pixelify Sans"'),
    document.fonts.load('800 40px Nunito'),
    document.fonts.load('600 40px Nunito'),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // fundo quadriculado
  ctx.fillStyle = STORY_COLORS.bg;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  ctx.fillStyle = STORY_COLORS.grid;
  for (let i = 0; i < STORY_W; i += 48) ctx.fillRect(i, 0, 3, STORY_H);
  for (let i = 0; i < STORY_H; i += 48) ctx.fillRect(0, i, STORY_W, 3);

  await drawScene(ctx);
  await drawGround(ctx);
  return { canvas, ctx };
}

// céu, nuvens, grama e os bichinhos do topo
async function drawScene(ctx) {
  if (STORY_THEME === 'dungeon') return drawDungeonScene(ctx);
  ctx.fillStyle = STORY_COLORS.sky;
  ctx.fillRect(0, 0, STORY_W, 190);
  ctx.fillStyle = STORY_COLORS.skyMid;
  ctx.fillRect(0, 190, STORY_W, 100);
  ctx.fillStyle = STORY_COLORS.skyLight;
  ctx.fillRect(0, 290, STORY_W, 30);
  drawPixelArt(ctx, 'cloud', 90, 40, 9);
  drawPixelArt(ctx, 'cloud', 800, 64, 8);
  ctx.fillStyle = STORY_COLORS.grassDark;
  ctx.fillRect(0, 320, STORY_W, 8);
  ctx.fillStyle = STORY_COLORS.grass;
  ctx.fillRect(0, 328, STORY_W, 92);
  ctx.fillStyle = STORY_COLORS.line;
  ctx.fillRect(0, 420, STORY_W, 6);

  const sprite = (name, x, bottom, scale) => drawStorySprite(ctx, name, x, bottom, scale);
  await sprite('tree', 10, 390, 7);
  await sprite('bush', 210, 400, 7);
  await sprite('flowerPink', 360, 404, 7);
  await sprite('chick', 470, 392, 8);
  await sprite('flowerYellow', 620, 380, 7);
  await sprite('flowerBlue', 730, 410, 7);
  await sprite('sunflower', 900, 392, 8);

  drawBrand(ctx, 150);
}

// chão de grama no rodapé, fechando a imagem como uma tela de jogo
async function drawGround(ctx) {
  if (STORY_THEME === 'dungeon') return drawDungeonGround(ctx);
  const top = 1800;
  ctx.fillStyle = STORY_COLORS.line;
  ctx.fillRect(0, top - 6, STORY_W, 6);
  ctx.fillStyle = STORY_COLORS.grassDark;
  ctx.fillRect(0, top, STORY_W, 8);
  ctx.fillStyle = STORY_COLORS.grass;
  ctx.fillRect(0, top + 8, STORY_W, STORY_H - top - 8);

  // tufinhos de grama
  ctx.fillStyle = '#A4C263';
  [[60, 1870], [250, 1900], [430, 1860], [610, 1905], [880, 1880], [1010, 1850]].forEach(([x, y]) => {
    ctx.fillRect(x, y, 8, 8);
    ctx.fillRect(x + 16, y - 8, 8, 16);
    ctx.fillRect(x + 32, y, 8, 8);
  });

  const sprite = (name, x, bottom, scale) => drawStorySprite(ctx, name, x, bottom, scale);
  await sprite('fence', 30, 1850, 6);
  await sprite('fence', 312, 1850, 6);
  await sprite('flowerPink', 470, 1890, 6);
  await sprite('flowerYellow', 590, 1860, 6);
  await sprite('cow', 700, 1895, 7);
  await sprite('mushroom', 950, 1890, 7);
}

// masmorra: parede de pedra com estandartes e os heróis no piso
async function drawDungeonScene(ctx) {
  await drawTiles(ctx, 'dWall', 0, 0, STORY_W, 384, 8);
  await drawTiles(ctx, 'dFloor', 0, 384, STORY_W, 36, 8);
  ctx.fillStyle = STORY_COLORS.line;
  ctx.fillRect(0, 420, STORY_W, 6);

  const sprite = (name, x, bottom, scale) => drawStorySprite(ctx, name, x, bottom, scale);
  await sprite('dBannerRed', 40, 256, 8);
  await sprite('dBannerBlue', 912, 256, 8);
  await sprite('dSkull', 130, 414, 5);
  await sprite('dKnight', 250, 414, 6);
  await sprite('dWizard', 470, 414, 6);
  await sprite('dElf', 690, 414, 6);
  await sprite('dChest', 870, 414, 6);

  drawBrand(ctx, 150);
}

async function drawDungeonGround(ctx) {
  const top = 1800;
  ctx.fillStyle = STORY_COLORS.line;
  ctx.fillRect(0, top - 6, STORY_W, 6);
  await drawTiles(ctx, 'dFloor', 0, top, STORY_W, STORY_H - top, 8);

  const sprite = (name, x, bottom, scale) => drawStorySprite(ctx, name, x, bottom, scale);
  await sprite('dCrate', 50, 1890, 6);
  await sprite('dFlaskRed', 230, 1880, 5);
  await sprite('dZombie', 420, 1895, 7);
  await sprite('dChest', 640, 1890, 6);
  await sprite('dFlaskGreen', 850, 1880, 5);
  await sprite('dSkull', 960, 1900, 5);
}

// repete um tile de pixel numa área (parede, piso)
async function drawTiles(ctx, name, x, y, w, h, scale) {
  const img = await loadStoryImage(STORY_SPRITES[name]);
  const tw = img.width * scale;
  const th = img.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let ty = y; ty < y + h; ty += th) {
    for (let tx = x; tx < x + w; tx += tw) ctx.drawImage(img, tx, ty, tw, th);
  }
  ctx.restore();
}

async function drawStorySprite(ctx, name, x, bottom, scale) {
  const img = await loadStoryImage(STORY_SPRITES[name]);
  ctx.drawImage(img, x, bottom - img.height * scale, img.width * scale, img.height * scale);
}

// título no céu: logo + PixelShelf + by Kyac
// (fica abaixo da barra do Instagram no topo; o rodapé do story é coberto pelo "Enviar mensagem")
function drawBrand(ctx, y) {
  ctx.font = '700 72px "Pixelify Sans"';
  const nameW = ctx.measureText('PixelShelf').width;
  ctx.font = '700 30px "Pixelify Sans"';
  const byW = ctx.measureText('by Kyac').width + 32;
  const logoW = 12 * 8;
  const total = logoW + 22 + nameW + 24 + byW;
  let x = (STORY_W - total) / 2;

  drawPixelArt(ctx, 'logo', x, y - 4, 8);
  x += logoW + 22;
  ctx.font = '700 72px "Pixelify Sans"';
  ctx.fillStyle = STORY_COLORS.titleShadow;
  ctx.fillText('PixelShelf', x + 4, y + 56);
  ctx.fillStyle = STORY_COLORS.ink;
  ctx.fillText('PixelShelf', x, y + 52);
  x += nameW + 24;
  pixelBox(ctx, x, y + 12, byW, 46, STORY_COLORS.yellowLight, 4);
  ctx.font = '700 30px "Pixelify Sans"';
  ctx.fillStyle = STORY_COLORS.ink;
  ctx.fillText('by Kyac', x + 16, y + 46);
}

async function drawBookFace(ctx, book, images, x, y, w, h, edge = 6) {
  pixelBox(ctx, x, y, w, h, STORY_COLORS.woodLight, edge, edge * 2);
  const url = images[book.coverId];
  if (url) {
    ctx.imageSmoothingEnabled = true;
    drawImageCover(ctx, await loadStoryImage(url), x, y, w, h);
    ctx.imageSmoothingEnabled = false;
  } else {
    // capa simples com título, como na estante
    ctx.fillStyle = CLOTH_COLORS[hashText(book.id) % CLOTH_COLORS.length];
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = STORY_COLORS.onWood;
    ctx.textAlign = 'center';
    const size = Math.round(w * 0.12);
    ctx.font = `800 ${size}px Nunito`;
    wrapText(ctx, book.title, w * 0.8, 5).forEach((line, i) => {
      ctx.fillText(line, x + w / 2, y + h * 0.22 + i * size * 1.15);
    });
    ctx.font = `700 ${Math.round(w * 0.08)}px Nunito`;
    ctx.fillText(book.author, x + w / 2, y + h * 0.88, w * 0.8);
    ctx.textAlign = 'left';
  }
  // lombada
  ctx.fillStyle = 'rgba(78, 59, 66, 0.35)';
  ctx.fillRect(x, y, Math.max(6, w * 0.04), h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x + Math.max(6, w * 0.04), y, Math.max(3, w * 0.02), h);
}

function drawPlank(ctx, x, y, w) {
  ctx.fillStyle = STORY_COLORS.plankTop;
  ctx.fillRect(x, y, w, 6);
  ctx.fillStyle = STORY_COLORS.woodLight;
  ctx.fillRect(x, y + 6, w, 14);
  ctx.fillStyle = STORY_COLORS.woodDark;
  ctx.fillRect(x, y + 20, w, 8);
  ctx.fillStyle = 'rgba(78, 59, 66, 0.4)';
  ctx.fillRect(x, y + 28, w, 8);
}

// fitinha do status pendurada embaixo do livro
function drawRibbon(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 20, 26);
  ctx.fillRect(x, y + 26, 7, 7);
  ctx.fillRect(x + 13, y + 26, 7, 7);
}

// caixa com a borda de cantos cortados (igual às caixas da página)
function pixelBox(ctx, x, y, w, h, fill, edge = 6, drop = 0) {
  if (drop) {
    ctx.fillStyle = STORY_COLORS.shadow;
    ctx.fillRect(x, y + h + edge, w, drop);
  }
  ctx.fillStyle = STORY_COLORS.line;
  ctx.fillRect(x, y - edge, w, h + edge * 2);
  ctx.fillRect(x - edge, y, w + edge * 2, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

// desenha um dos SPRITES do script.js, pixel por pixel
function drawPixelArt(ctx, name, x, y, scale, colorOverrides = {}) {
  const { rows, colors } = SPRITES[name];
  rows.forEach((row, ry) => {
    [...row].forEach((char, rx) => {
      const color = colorOverrides[char] || colors[char];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x + rx * scale, y + ry * scale, scale, scale);
    });
  });
}

// imagem preenchendo a área toda, cortando o que sobrar (igual object-fit: cover)
function drawImageCover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

// quebra o texto em linhas que cabem na largura; corta com "…" se passar do limite
function wrapText(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

function loadStoryImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

// Sprites do Sprout Lands (Cup Nooble) usados no story, embutidos em base64:
// abrindo a página pelo arquivo, o navegador não deixa exportar um canvas com imagens da pasta.
const STORY_SPRITES = {
  tree: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAfCAMAAADKrP1yAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAA2UExURVBAhgAAAFBAhl96eZe7jq7UmcLgmq9ndqNbcOi1rNmamr11fopKcG6WfJBiXap5WbaJYsSabCg7ikoAAAADdFJOUwAAHgB5+b0AAAAHdElNRQfqDB4VBQxgEYYcAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTMwVDIxOjAyOjIzKzAwOjAwd+SKtAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyMi0wMS0wNVQxMToxOToyNCswMDowMDVCpRcAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMzBUMjE6MDU6MTIrMDA6MDCbiAT5AAAA50lEQVQoz22SW3LEIAwEAQnkLI+F+182pUFa4036wxTTCOSCEAxyMIsxREDEGTBTRBruuJSSS8lMqiBstYm7iNiykg01IRJD7Hx/tSZEsn32IFLkgvB2NvLzklpbZvoS16vWj2CRLJf5q0ptzBBevhtqrWU7w8qZOWdGT9YVe/kJ4T9a+871jM7/0FX0zr0z64gMPIUIy3UKwN63rkFX2EKV9Y2CLRz03V2cpjXP9w0eSlOyG4Q62M/DXkmM4w2Gz28xNZ9/RBoTjPQQKaUx11xrjZTSLTRfhhsXyUU6BYy6PT4P/2DBLxHdEO+2QBSrAAAAAElFTkSuQmCC',
  bush: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAwUExURQAAAF96eW2KfnGPgG2MfVBAhlBAhl96eZe7jq7UmcLgmqNbcIpKcNmamr11fm6WfLfgo+wAAAAHdFJOUwAAAAAAAB6va9c7AAAAB3RJTUUH6gweFQUMYBGGHAAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0zMFQyMTowMjoyMyswMDowMHfkirQAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjItMDEtMDVUMTE6MTk6MjQrMDA6MDA1QqUXAAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTMwVDIxOjA1OjEyKzAwOjAwm4gE+QAAAI1JREFUCNcVxrENwjAQBdDPCIiCETICIzABjGBaV8SdSx8KUtpcYAGHEbyAI0XKBh7BrS2BdCivesC+aVsNYHcyo3caOBgePTvg+Jh48oNGwxN/QtQwzPxKs4PpwvzOcUuKw0Ia52eORORgaSEiKrC1fsMqBVakS7EvuNX+l1e5Q4nIIqJw3SYKuKgN8Ac15UsoPprfoQAAAABJRU5ErkJggg==',
  flowerPink: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAJBAMAAAAWSsseAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAkUExURQAAAFBAhr11fq9ndvPYxei1rGeDXMDUcNmamo2xXXihWFZlYO2z1FwAAAACdFJOUwAejJzwWwAAAAd0SU1FB+oMHhUFDGARhhwAAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTItMzBUMjE6MDI6MjMrMDA6MDB35Iq0AAAAJXRFWHRkYXRlOm1vZGlmeQAyMDIyLTAxLTA1VDExOjE5OjI0KzAwOjAwNUKlFwAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMi0zMFQyMTowNToxMiswMDowMJuIBPkAAABISURBVAjXY2BgUlJmYGBgUHENNWBgYFBVUjVgYEgzDQ01S2BIL+5oLk9gSJ85a+b0BAaxzGkz0wQYGKU37hZkYGBgFBBkYAAAf0gNcoJKIn0AAAAASUVORK5CYII=',
  chick: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAMBAMAAABGh1qtAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAbUExURQAAAFBAhpBiXcWAhvPywHVMYNTBaejPpsSabHnICWcAAAACdFJOUwAejJzwWwAAAAd0SU1FB+oMHhUcDPsRLwQAAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTItMzBUMjE6MDU6MTIrMDA6MDC9wJ2aAAAAJXRFWHRkYXRlOm1vZGlmeQAyMDI2LTEyLTMwVDIxOjA1OjEyKzAwOjAwzJ0lJgAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMi0zMFQyMToyODoxMiswMDowMDYaNogAAABRSURBVAjXJcjbDUBAFAbh2a3AUcHZtaEAHcjvUoAKRBTgRQmULWJevmSAmPlqegeiNABl1OpQNO3+PckpP50WzU587uuE0G5HAqtTtopgZsYLwLALdB3uDOMAAAAASUVORK5CYII=',
  flowerYellow: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAJBAMAAAAWSsseAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAkUExURQAAAFBAhrCWQ5V6S/PywOrheGeDXMDUcNTBaY2xXXihWFZlYErtnVQAAAACdFJOUwAejJzwWwAAAAd0SU1FB+oMHhUFDGARhhwAAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTItMzBUMjE6MDI6MjMrMDA6MDB35Iq0AAAAJXRFWHRkYXRlOm1vZGlmeQAyMDIyLTAxLTA1VDExOjE5OjI0KzAwOjAwNUKlFwAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMi0zMFQyMTowNToxMiswMDowMJuIBPkAAABISURBVAjXY2BgUjJmYGBgUHENNWBgYDBVUjVgYEgzDQ01S2BIL+5oLk9gSJ85a+b0BAaxzGkz0wQYGKU37hZkYGBgFBBkYAAAhegNkgnHr5MAAAAASUVORK5CYII=',
  flowerBlue: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAMBAMAAABGh1qtAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAkUExURQAAAFBAhl9pnFVXk8vg3pKy1HGAsWeDXMDUcHihWI2xXVZlYEBx4FgAAAACdFJOUwAejJzwWwAAAAd0SU1FB+oMHhUFDGARhhwAAAAldEVYdGRhdGU6Y3JlYXRlADIwMjYtMTItMzBUMjE6MDI6MjMrMDA6MDB35Iq0AAAAJXRFWHRkYXRlOm1vZGlmeQAyMDIyLTAxLTA1VDExOjE5OjI0KzAwOjAwNUKlFwAAACh0RVh0ZGF0ZTp0aW1lc3RhbXAAMjAyNi0xMi0zMFQyMTowNToxMiswMDowMJuIBPkAAABNSURBVAjXY2BgUjJmYGBgUHENNQBRSaogSjUNTJlCqVCQXHmxsXF5AUNFe2V5RwFDxaqVq1YUMIhXLV9VLsDAKL1xtyADAwOjgCADAwByGBHPYSwqvgAAAABJRU5ErkJggg==',
  sunflower: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAAdBAMAAABoJEDXAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAtUExURQAAAFBAhlBAhrCWQ+7um+rheJV6S9TBaap5WZBiXXihWFZlYMDUcGeDXI2xXVg5lfUAAAADdFJOUwAAHgB5+b0AAAAHdElNRQfqDB4VBQxgEYYcAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTMwVDIxOjAyOjIzKzAwOjAwd+SKtAAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyMi0wMS0wNVQxMToxOToyNCswMDowMDVCpRcAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMzBUMjE6MDU6MTIrMDA6MDCbiAT5AAAApElEQVQI13XMwQnCQBSE4R8DOSwEFBuQ7UBUrMAS1lxz0VRgSAeuFUhuew7BBtKBRLGBZwGiqUE2Rjx5me8dZh4wnk1HQwjmZp0Ai52JM2CZF8cMgpU9FCYhMNZ+PfTaOIE0t3vfT/tduDGZ/0O49aiSmtKhGieqcUTXh5yeN5BaavE9PtlbOsSPqjPio2qdqPZC1L7k3v7f/RzIpEOL7g6tNbwBfuBC7Phx8RwAAAAASUVORK5CYII=',
  cow: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABsAAAASBAMAAABY9biuAAAAGFBMVEUAAABQQIaQYl3z5cLcuYrotax1TGDZmpplV6P1AAAAAnRSTlMAHoyc8FsAAACQSURBVBjTRY7RDcMgDERdT1AyATnoAjjJAHDKAhXqJN2/AqftiQ8/3TOyiEejRvknRS0/0JiAIvh2JZMGmz6QbCOtTATb48mzHaVHESVbAU87bOwqaVfc9bn36VYzo6X91d9RJMNsYyu7t9DZGoB5hX+18TpZ6bkw5IpcwfU+6BZyDbkuXIPjso6HEFz+ZsgfS3sfk7gUzdgAAAAASUVORK5CYII=',
  fence: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAQBAMAAACigOGCAAAAD1BMVEUAAAC3imLoz6aqeVnEmmyqe//tAAAAAXRSTlMAQObYZgAAAEhJREFUGNNjYMADBAWx04xKSgLYaNwSzE4qhi4uLi7CCNoAIuHiYgwGCBouYYCNBjEgRiBoQkaJOEIEEDRUQlDQABuN2+c0BwCvERpvsFYaIAAAAABJRU5ErkJggg==',
  mushroom: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAALBAMAAAC0QAErAAAAGFBMVEUAAABQQIaKSnDz2MW9dX6vZ3botaxxOXDUqjOZAAAAAnRSTlMAHoyc8FsAAABESURBVAjXFcSxEYAgDEDRbyYgFW0uHhPgBJIJOHAD7Nm/8XzFA3EDzrhB6tUMaf8lIjplxOzIfJaBuwP53XDkuhOoKh8g2gjCPTZOZQAAAABJRU5ErkJggg==',
  // tema Masmorra (0x72 DungeonTileset II, CC0)
  dWall: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwBAMAAABTZWEsAAAAElBMVEUAAAAiIiKqjXpIOzrTv6l3XFUrjp/DAAAAAXRSTlMAQObYZgAAAKpJREFUOMvtkt0JwzAMhLWCqmaAaANzE4R6AT9o/1WKf6hbiGw/phCB+JA4LNk+ojsuEzwJUlHddVePpI/WcEjxGV9HPKJHss0sWTKPBAECAjwSJIPhcX7NVIdZZ273mtowdGZBr5sgoDMLej3fwcokY4+EOlk8Un0ViMeFHTazUZa/GGURiAg8ru1wPT/88sQPX+RTP3wYAq/sMPBDFYz8wMxDP9QT/sEPbzQMwVPQwH5jAAAAAElFTkSuQmCC',
  dFloor: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAgAgMAAADf85YXAAAACVBMVEUiIiJIOzp3XFU6yN7eAAAAz0lEQVQoz3VQMQ7CMAx0K2XoxpKKkaVI/KIMLExF6lnA1qVSn8EfCE9ApK9EiZM2QaLSydX5LmebCurbFKQBXtG9CAAnqDNiAlgsRiyFI1znXq0qp8CmM3DVwVsU9JJE0jmvCvHu5uUN/8O6FMIEyxXB0kCISyBYSYoewi59nPSYEHa0s33b2dfRzvT/Hk2YNA7Ep3QwgJ/JtpyCpvyETKW5LZv6bekw5BYqVa5QLdznur6S6gwHQh6tBp1bygd+UpTIax1TArGNsZ+93CHWL11Tlsf+b4vjAAAAAElFTkSuQmCC',
  dBannerRed: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAGFBMVEV3XFUiIiJIOzq2y8+fKU7cSnvaTjg4Ji0k9YmVAAAAZklEQVQI1yXMQQrDMAxE0e8bREqga0+g56iT4H2h+ARF9z9CUKzNaPF5sEChgNZT+1mF7GdbM2E2rt7MKIyIDyD1iENCGhGqTxORDbN5Ib3/cchRHa3nYxM0WL6Ux3GXPJ1c93Tm3Z2YEx0ONW0PAAAAAElFTkSuQmCC',
  dBannerBlue: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAGFBMVEV3XFUiIiJIOzq2y89ZVr1y1s5WmMw4Ji1NCiKnAAAAZklEQVQI1yXMQQrDMAxE0e8bREqga0+g56iT4H2h+ARF9z9CUKzNaPF5sEChgNZT+1mF7GdbM2E2rt7MKIyIDyD1iENCGhGqTxORDbN5Ib3/cchRHa3nYxM0WL6Ux3GXPJ1c93Tm3Z2YEx0ONW0PAAAAAElFTkSuQmCC',
  dKnight: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAcBAMAAACaHyIpAAAAFVBMVEUAAAAiIiLaTjjuji5y1s799+1BcIm6du1gAAAAAXRSTlMAQObYZgAAAGBJREFUCNetjNEJgDAMRJMNvI5QJyhdIR3BAYR4+48gSangh3+GgzzukhP5awDk1tr7FlBQe0tHyt5mhgpEqGZ2TCAZlppPS83dry9YN8+X2cgekr6axxsIMOEMBWwhuQFyrxZ1SuXqaQAAAABJRU5ErkJggg==',
  dWizard: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAcBAMAAACaHyIpAAAAGFBMVEUAAAAiIiJZVr1WmMzTv6n99+2KUD61gFenl66DAAAAAXRSTlMAQObYZgAAAGpJREFUCNetzMENgDAIBVC6gbQmnkvjBOgAHjqAB/TsoXGErm9oJXEAOb18PgD8Pm4wRAMhdnlK2JPE3HqemaIlGmEfAJfLWWVQXFPVsw+Ou5a2EhHtgM8vwiKy6+fA2bA2OKJZNgXiKAgP8SwSWLTZ5OQAAAAASUVORK5CYII=',
  dElf: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAcBAMAAACaHyIpAAAAG1BMVEUAAAAiIiLuji76yz7aTjj8y6NWmMw9c09Lp0f5kAw/AAAAAXRSTlMAQObYZgAAAGlJREFUCNe9zrENgDAMBMD3BnaqlJCMYCGoEYxgRmADRE3nsZEJEhvwzZ/kwg/8GhKRB6kUDVFVVWUgRVcGLbOZdYF1t43xAWkwswfaQEXH4+yBVKfJvTBEsrtL3Nz9ilf5BZ0RbiNEGDeZuhcfGzeCKwAAAABJRU5ErkJggg==',
  dZombie: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAD1BMVEUAAAAiIiLTv6k9c0+qjXrxwAjOAAAAAXRSTlMAQObYZgAAADNJREFUCNdjYCATCAoKCgqAGEJKSkpoDEUhRTSGspEyKkPEUdAFzBB0ZBQBMxgFGQQFGADbdwTpAuvUjQAAAABJRU5ErkJggg==',
  dChest: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAFVBMVEUAAAAiIiL6yz5iIy/uji6PQCnFYCXiHoOjAAAAAXRSTlMAQObYZgAAAF5JREFUCNdlyMENgCAQRNFpYUS5y1YAqwWYQAFGKIAL/ZdgIFyM7zCZfOCPcygkGYg1xRhjvmCltdZChU395Popz9nLIi6ICzuYeAgzYaik0mPTolr0himDh9HBg9MLbVgWD9YnafwAAAAASUVORK5CYII=',
  dSkull: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQAgMAAABinRfyAAAADFBMVEUAAADTv6mqjXoiIiJ57ovFAAAAAXRSTlMAQObYZgAAACdJREFUCNdjYCACsC1gYGAQzWBgYDC/ASKuMDAwyMYwMDAI/kFXCgCIoATEfEcAtAAAAABJRU5ErkJggg==',
  dFlaskRed: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAGFBMVEUAAAAiIiKPQCnFYCX99+22y8/aTjjuji7YKiSeAAAAAXRSTlMAQObYZgAAAEhJREFUCNdjYMAHBAUFBcEMIWVjQzBDJDTUEcxgdA0RgDDcUiAMkZQ0R4iAW1o6SIjRPSUdwnBLLwMzGETKywshugQFBbDZCACGMQqWz81MpgAAAABJRU5ErkJggg==',
  dFlaskGreen: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAGFBMVEUAAAAiIiKPQCnFYCX99+22y889c09Lp0fTqTIqAAAAAXRSTlMAQObYZgAAAEhJREFUCNdjYMAHBAUFBcEMIWVjQzBDJDTUEcxgdA0RgDDcUiAMkZQ0R4iAW1o6SIjRPSUdwnBLLwMzGETKywshugQFBbDZCACGMQqWz81MpgAAAABJRU5ErkJggg==',
  dCrate: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAYBAMAAAABjmA/AAAAD1BMVEUAAAAiIiKPQCliIy/uji4FrjdgAAAAAXRSTlMAQObYZgAAAD9JREFUCNdjYMANGAXBQICBUclIWUlZiXKGCxiARMBAgIFR2djY2NgIxFASUlQiyFBSAjNUQMY4IZsDcyoMAAAydhLl914rqQAAAABJRU5ErkJggg==',
};
