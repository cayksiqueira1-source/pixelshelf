// Interface da PixelShelf. Os dados vêm do storage.js (objeto Library).

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const STATUS_LABEL = { read: 'Lido', reading: 'Lendo', want: 'Quero ler' };

const GENRE_SUGGESTIONS = [
  'Romance', 'Fantasia', 'Ficção científica', 'Suspense', 'Mistério', 'Terror',
  'Biografia', 'História', 'Poesia', 'Clássico', 'Não ficção', 'HQ e mangá',
];

const QUOTES = [
  { text: 'Sempre imaginei que o paraíso fosse uma espécie de biblioteca.', author: 'Jorge Luis Borges' },
  { text: 'Ler é sonhar pela mão de outrem.', author: 'Fernando Pessoa' },
  { text: 'Um país se faz com homens e livros.', author: 'Monteiro Lobato' },
  { text: 'Um quarto sem livros é como um corpo sem alma.', author: 'Cícero' },
];

// Cores para livros sem foto de capa
const CLOTH_COLORS = ['#78A158', '#BD757E', '#658CA1', '#D79E61', '#7B568C', '#AA7959'];

// Desenhos em pixel art: cada letra é um pixel e vira uma cor
const SPRITES = {
  logo: {
    colors: { o: '#754C60', p: '#E8B5AC', g: '#A4C263', b: '#8CBFC2', w: '#F3F4E7' },
    rows: [
      'ooo.........',
      'opo.ooo.....',
      'opo.ogo.ooo.',
      'owo.ogo.obo.',
      'opo.owo.obo.',
      'opo.ogo.owo.',
      'opo.ogo.obo.',
      'ooooooooooo.',
    ],
  },
  star: {
    colors: { o: '#754C60', y: '#F2CF8C' },
    rows: [
      '....o....',
      '...oyo...',
      'oooyyyooo',
      'oyyyyyyyo',
      '.oyyyyyo.',
      '.oyyoyyo.',
      'oyyo.oyyo',
      'ooo...ooo',
    ],
  },
  cloud: {
    colors: { w: '#FFFFFF' },
    rows: [
      '......wwww......',
      '...wwwwwwwwww...',
      '.wwwwwwwwwwwwww.',
      'wwwwwwwwwwwwwwww',
      '.wwwwwwwwwwwwww.',
    ],
  },
};

const SVG_NS = 'http://www.w3.org/2000/svg';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  books: [],
  profile: { name: '', avatarId: null },
  images: {}, // id da imagem -> url
  filter: {
    status: 'all',
    genre: '',
    search: '',
    sort: localStorage.getItem('pixelshelf-sort') || 'recent',
  },
  booksPerRow: 0,
  openBookId: null,
  editingId: null,
  justAddedId: null,
  movedId: null, // livro que acabou de ser arrastado (ganha uma animaçãozinha)
  // imagens escolhidas e ainda não salvas (null = remover)
  pendingCover: undefined,
  pendingAvatar: undefined,
  share: null, // imagem gerada pro story { blob, name }
};

const dialogs = {
  detail: $('[data-dialog="detail"]'),
  form: $('[data-dialog="book-form"]'),
  customize: $('[data-dialog="customize"]'),
  confirm: $('[data-dialog="confirm"]'),
  share: $('[data-dialog="share"]'),
};

const bookForm = $('[data-book-form]');
const customizeForm = $('[data-customize-form]');
const shelves = $('[data-shelves]');

// ---------- Inicialização ----------

async function init() {
  applyTheme(getSavedTheme());
  $$('[data-sprite]').forEach((el) => el.prepend(pixelSprite(el.dataset.sprite)));
  setupEvents();
  try {
    await Library.init();
    state.books = await Library.getBooks();
    state.profile = await Library.getProfile();
    await loadImages();
  } catch (error) {
    console.error(error);
    showToast('Não consegui abrir seus dados salvos neste navegador.', 'error');
  }
  $('[data-filter="sort"]').value = state.filter.sort;
  shelves.removeAttribute('aria-busy');
  renderAll();
}

async function loadImages() {
  const ids = [
    state.profile.avatarId,
    ...state.books.map((book) => book.coverId),
  ].filter((id) => id && !state.images[id]);

  await Promise.all(ids.map(async (id) => {
    state.images[id] = await Library.getImageUrl(id);
  }));
}

function renderAll() {
  renderProfile();
  renderStats();
  renderGenreFilter();
  renderShelves();
}

// ---------- Perfil e boas-vindas ----------

function renderProfile() {
  const { name, avatarId } = state.profile;
  const firstName = name.split(' ')[0];

  $('[data-profile-name]').textContent = name || 'Seu perfil';
  $$('[data-avatar]').forEach((el) => setAvatar(el, state.images[avatarId]));
  $('[data-nameplate]').textContent = name ? `Estante de ${firstName}` : 'Minha estante';

  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Boa noite' : hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  $('[data-greeting]').textContent = name ? `${greeting}, ${firstName}` : 'Boas-vindas à sua biblioteca';

  // a frase do usuário ou, se não tiver, uma frase diferente por dia
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const quote = state.profile.quote
    ? { text: state.profile.quote, author: state.profile.quoteAuthor }
    : QUOTES[dayOfYear % QUOTES.length];
  const text = quote.text.replace(/^["“”']+|["“”']+$/g, ''); // tira aspas que a pessoa já digitou
  $('[data-quote-text]').textContent = `“${text}”`;
  $('[data-quote-author]').textContent = quote.author ? `— ${quote.author}` : '';
}

function renderWelcomeMessage() {
  const message = $('[data-welcome-message]');
  const reading = state.books.filter((b) => b.status === 'reading');
  const readCount = state.books.filter((b) => b.status === 'read').length;

  message.replaceChildren();
  if (state.books.length === 0) {
    message.textContent = 'Sua estante está pronta. Que tal começar pelo último livro que você leu?';
  } else if (reading.length > 0) {
    const title = document.createElement('em');
    title.textContent = reading[0].title;
    const others = reading.length > 1 ? ` e mais ${reading.length - 1}` : '';
    message.append('Você está lendo ', title, `${others}. Boa leitura!`);
  } else if (readCount > 0) {
    message.textContent = `Você já leu ${readCount} ${readCount === 1 ? 'livro' : 'livros'}. Qual vem agora?`;
  } else {
    message.textContent = 'Sua lista de desejos está crescendo. Qual vai ser o primeiro?';
  }
}

function setAvatar(container, url) {
  const img = $('img', container);
  img.hidden = !url;
  if (url) img.src = url;
  else img.removeAttribute('src');
  container.classList.toggle('has-image', Boolean(url));
}

// ---------- Estatísticas e filtros ----------

function renderStats() {
  const count = (status) => state.books.filter((b) => b.status === status).length;
  $('[data-count="all"]').textContent = state.books.length;
  $('[data-count="read"]').textContent = count('read');
  $('[data-count="reading"]').textContent = count('reading');
  $('[data-count="want"]').textContent = count('want');

  // barrinha de progresso estilo videogame: quanto da estante já foi lido
  const total = state.books.length;
  const read = count('read');
  const filled = total ? Math.round((read / total) * 20) : 0;
  const blocks = Array.from({ length: 20 }, (_, i) => {
    const block = document.createElement('span');
    if (i < filled) block.className = 'is-on';
    return block;
  });
  $('[data-xp-bar]').replaceChildren(...blocks);
  $('[data-xp-text]').textContent = total ? `${read}/${total} lidos` : '0 lidos';

  $$('[data-stat]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.stat === state.filter.status));
  });
  renderWelcomeMessage();
}

function getGenres() {
  const genres = state.books.map((b) => b.genre).filter(Boolean);
  return [...new Set(genres)].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

function renderGenreFilter() {
  const select = $('[data-filter="genre"]');
  const genres = getGenres();
  if (!genres.includes(state.filter.genre)) state.filter.genre = '';

  select.replaceChildren(new Option('Todos os gêneros', ''));
  genres.forEach((genre) => select.add(new Option(genre, genre)));
  select.value = state.filter.genre;
  select.disabled = genres.length === 0;

  // sugestões do campo gênero no formulário
  const datalist = $('[data-genre-list]');
  const suggestions = [...new Set([...genres, ...GENRE_SUGGESTIONS])];
  datalist.replaceChildren(...suggestions.map((genre) => new Option(genre)));
}

function setStatusFilter(status) {
  state.filter.status = status;
  $(`input[name="status-filter"][value="${status}"]`).checked = true;
  renderStats();
  renderShelves();
}

// ignora maiúsculas e acentos na busca
function normalize(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function getVisibleBooks() {
  const { status, genre, search, sort } = state.filter;
  const term = normalize(search);

  const books = state.books.filter((book) =>
    (status === 'all' || book.status === status) &&
    (!genre || book.genre === genre) &&
    (!term || normalize(`${book.title} ${book.author}`).includes(term))
  );

  return sortBooks(books, sort);
}

function sortBooks(books, sort) {
  const byText = (field) => (a, b) => a[field].localeCompare(b[field], 'pt-BR');
  const sorters = {
    recent: (a, b) => b.createdAt.localeCompare(a.createdAt),
    title: byText('title'),
    author: byText('author'),
    rating: (a, b) => b.rating - a.rating || byText('title')(a, b),
    // ordem arrastada pelo usuário; livros novos (sem posição) vão pro fim
    manual: (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity) || a.createdAt.localeCompare(b.createdAt),
  };
  return books.sort(sorters[sort] || sorters.recent);
}

// ---------- Estante ----------

// quantos livros cabem em uma prateleira
function calcBooksPerRow() {
  const style = getComputedStyle(shelves);
  const bookWidth = parseFloat(style.getPropertyValue('--book-w'));
  const gap = parseFloat(style.getPropertyValue('--book-gap'));
  const width = shelves.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  return Math.max(2, Math.floor((width + gap) / (bookWidth + gap)));
}

function renderShelves() {
  const books = getVisibleBooks();
  const perRow = calcBooksPerRow();
  state.booksPerRow = perRow;

  // estante vazia mostra só uma prateleira; com livros, no mínimo duas
  const rowCount = books.length ? Math.max(2, Math.ceil(books.length / perRow)) : 1;
  shelves.classList.toggle('is-empty', books.length === 0);
  const rows = [];
  for (let i = 0; i < rowCount; i++) {
    const shelf = document.createElement('div');
    shelf.className = 'shelf';
    const list = document.createElement('ul');
    list.className = 'shelf__books';
    books.slice(i * perRow, (i + 1) * perRow).forEach((book) => list.append(createBookElement(book)));
    const plank = document.createElement('div');
    plank.className = 'shelf__plank';
    shelf.append(list, plank);
    rows.push(shelf);
  }
  shelves.replaceChildren(...rows);

  renderShelfMessage(books.length);
  renderSummary(books.length);

  if (state.justAddedId) {
    $(`.book[data-id="${state.justAddedId}"]`)?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    state.justAddedId = null;
  }
  state.movedId = null;
}

// Tira o livro do lugar e coloca antes/depois de outro (ou no fim)
async function moveBook(id, targetId, side) {
  if (id === targetId) return;
  // parte da ordem que está na tela, considerando todos os livros (até os filtrados)
  const ids = sortBooks([...state.books], state.filter.sort)
    .map((book) => book.id)
    .filter((bookId) => bookId !== id);
  const index = targetId ? ids.indexOf(targetId) + (side === 'after' ? 1 : 0) : ids.length;
  ids.splice(index, 0, id);

  try {
    state.books = await Library.saveOrder(ids);
    state.filter.sort = 'manual';
    localStorage.setItem('pixelshelf-sort', 'manual');
    $('[data-filter="sort"]').value = 'manual';
    state.movedId = id;
    renderShelves();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// solta antes ou depois do livro, conforme o lado em que o mouse está
function dropSide(event, bookElement) {
  const rect = bookElement.getBoundingClientRect();
  return event.clientX > rect.left + rect.width / 2 ? 'after' : 'before';
}

function clearDropMarks() {
  $$('.book.drop-before, .book.drop-after', shelves).forEach((el) => el.classList.remove('drop-before', 'drop-after'));
}

function createBookElement(book) {
  const item = document.createElement('li');
  item.className = 'book';
  item.dataset.id = book.id;
  item.classList.toggle('is-new', book.id === state.justAddedId);
  item.classList.toggle('is-out', book.id === state.openBookId);
  item.classList.toggle('is-moved', book.id === state.movedId);
  item.draggable = true;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'book__btn';
  button.setAttribute('aria-label', `${book.title}, de ${book.author}. ${STATUS_LABEL[book.status]}.`);
  button.addEventListener('click', () => openDetail(book.id));

  const label = document.createElement('span');
  label.className = 'book__label';
  label.setAttribute('aria-hidden', 'true');
  const title = document.createElement('strong');
  title.textContent = book.title;
  const author = document.createElement('span');
  author.textContent = book.author;
  label.append(title, author);

  button.append(createBookFace(book), createRibbon(book.status), label);
  item.append(button);
  return item;
}

// Foto da capa ou, sem foto, uma capa simples com título e autor
function createBookFace(book) {
  const face = document.createElement('span');
  face.className = 'book-face';
  const coverUrl = state.images[book.coverId];

  if (coverUrl) {
    const img = document.createElement('img');
    img.src = coverUrl;
    img.alt = '';
    img.decoding = 'async';
    face.append(img);
  } else {
    face.classList.add('book-face--cloth');
    face.style.setProperty('--cloth', CLOTH_COLORS[hashText(book.id) % CLOTH_COLORS.length]);
    const title = document.createElement('span');
    title.className = 'book-face__title';
    title.textContent = book.title;
    // palavra comprida ("Frankenstein") ganha fonte menor pra não quebrar no meio
    const longestWord = Math.max(...book.title.split(/\s+/).map((word) => word.length));
    if (longestWord > 8) title.style.setProperty('--title-size', longestWord > 11 ? '0.095' : '0.11');
    const author = document.createElement('span');
    author.className = 'book-face__author';
    author.textContent = book.author;
    face.append(title, author);
  }
  return face;
}

function createRibbon(status) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', `ribbon ribbon--${status} book__ribbon`);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#i-ribbon');
  svg.append(use);
  return svg;
}

function hashText(text) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

function renderShelfMessage(visibleCount) {
  const box = $('[data-shelf-message]');
  box.replaceChildren();
  box.hidden = visibleCount > 0;
  if (visibleCount > 0) return;

  const title = document.createElement('p');
  title.className = 'bookcase__message-title';
  const text = document.createElement('p');
  const button = document.createElement('button');
  button.type = 'button';

  if (state.books.length === 0) {
    const chest = document.createElement('span');
    chest.className = 'chest';
    box.append(chest);
    title.textContent = 'Sua estante ainda está vazia';
    text.textContent = 'Adicione o primeiro livro: um que você amou, um que está lendo ou um que quer ler.';
    button.className = 'btn btn--primary';
    button.textContent = 'Adicionar meu primeiro livro';
    button.addEventListener('click', () => openForm());
  } else {
    title.textContent = 'Nenhum livro encontrado';
    text.textContent = state.filter.search
      ? `Nada com “${state.filter.search}” nos filtros atuais.`
      : 'Nenhum livro combina com esses filtros.';
    button.className = 'btn btn--secondary';
    button.textContent = 'Limpar filtros';
    button.addEventListener('click', clearFilters);
  }
  box.append(title, text, button);
}

function renderSummary(visibleCount) {
  const total = state.books.length;
  const summary = $('[data-summary]');
  if (total === 0) summary.textContent = 'Nenhum livro ainda';
  else if (visibleCount === total) summary.textContent = `${total} ${total === 1 ? 'livro' : 'livros'}`;
  else summary.textContent = `Mostrando ${visibleCount} de ${total} livros`;
}

function resetFilters() {
  state.filter = { ...state.filter, status: 'all', genre: '', search: '' };
  $('[data-filter="query"]').value = '';
  $('[data-filter="genre"]').value = '';
  $('input[name="status-filter"][value="all"]').checked = true;
}

function clearFilters() {
  resetFilters();
  renderStats();
  renderShelves();
}

// ---------- Detalhes do livro ----------

function findBook(id) {
  return state.books.find((book) => book.id === id);
}

function openDetail(id) {
  const book = findBook(id);
  if (!book) return;
  state.openBookId = id;
  fillDetail(book);

  const shelfCover = $(`.book[data-id="${id}"] .book-face`);
  dialogs.detail.showModal();
  $('[data-detail-status] input:checked')?.blur();

  if (shelfCover) {
    flyCover(shelfCover, $('[data-detail-cover]'));
    shelfCover.closest('.book').classList.add('is-out');
  }
}

function fillDetail(book) {
  const cover = $('[data-detail-cover]');
  const face = createBookFace(book);
  cover.className = face.className + ' detail__cover';
  cover.style.cssText = face.style.cssText;
  cover.replaceChildren(...face.childNodes);

  $('[data-detail-title]').textContent = book.title;
  $('[data-detail-author]').textContent = book.author;
  $('[data-detail-genre]').textContent = book.genre;
  $('[data-detail-genre]').hidden = !book.genre;

  const rating = $('[data-detail-rating]');
  rating.replaceChildren(...createStars(book.rating));
  rating.setAttribute('aria-label', book.rating ? `Nota ${book.rating} de 5` : 'Sem nota');

  $(`[data-detail-status] input[value="${book.status}"]`).checked = true;

  const notes = $('[data-detail-notes]');
  notes.textContent = book.notes;
  notes.hidden = !book.notes;

  const dates = [`Adicionado em ${formatDate(book.createdAt)}`];
  if (book.finishedAt) dates.push(`lido em ${formatDate(book.finishedAt)}`);
  else if (book.startedAt) dates.push(`começou em ${formatDate(book.startedAt)}`);
  $('[data-detail-meta]').textContent = dates.join(' · ');
}

function createStars(value) {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    const star = document.createElement('span');
    star.className = i <= value ? 'star is-on' : 'star';
    star.append(pixelSprite('star'));
    stars.push(star);
  }
  if (!value) {
    const text = document.createElement('span');
    text.className = 'detail__no-rating';
    text.textContent = 'Sem nota';
    stars.push(text);
  }
  return stars;
}

// Animação da capa saindo da estante pros detalhes (e voltando)
function flyCover(from, to, reverse = false) {
  if (reduceMotion) return Promise.resolve();
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const start = { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` };
  const end = { transform: 'none' };

  dialogs.detail.classList.add('is-flying');
  const animation = to.animate(reverse ? [end, start] : [start, end], {
    duration: reverse ? 380 : 520,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    fill: reverse ? 'forwards' : 'none',
  });
  return animation.finished
    .catch(() => {})
    .then(() => dialogs.detail.classList.remove('is-flying'));
}

async function closeDetail({ animate = true } = {}) {
  const dialog = dialogs.detail;
  if (!dialog.open || dialog.classList.contains('is-closing')) return;

  const shelfBook = $(`.book[data-id="${state.openBookId}"]`);
  const cover = $('[data-detail-cover]');

  if (animate && shelfBook) {
    dialog.classList.add('is-closing');
    await flyCover($('.book-face', shelfBook), cover, true);
  }
  dialog.close();
  dialog.classList.remove('is-closing');
  cover.getAnimations().forEach((animation) => animation.cancel());
  shelfBook?.classList.remove('is-out');
  state.openBookId = null;
}

async function changeStatus(status) {
  const id = state.openBookId;
  try {
    const book = await Library.updateBook(id, { status });
    replaceBookInState(book);
    fillDetail(book);
    renderStats();
    renderShelves();
    showToast(`Marcado como “${STATUS_LABEL[status]}”.`);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function replaceBookInState(book) {
  state.books = state.books.map((b) => (b.id === book.id ? book : b));
}

// ---------- Formulário de adicionar / editar ----------

function openForm(book = null) {
  bookForm.reset();
  clearFieldErrors();
  state.editingId = book ? book.id : null;
  state.pendingCover = undefined;

  $('[data-form-title]').textContent = book ? 'Editar livro' : 'Adicionar livro';
  $('[data-submit-label]').textContent = book ? 'Salvar alterações' : 'Colocar na estante';

  if (book) {
    bookForm.title.value = book.title;
    bookForm.author.value = book.author;
    bookForm.genre.value = book.genre;
    bookForm.notes.value = book.notes;
    $(`input[name="status"][value="${book.status}"]`, bookForm).checked = true;
    $(`input[name="rating"][value="${book.rating}"]`, bookForm).checked = true;
  }
  showCoverPreview(book ? state.images[book.coverId] : null);
  updateStars();
  updateNotesCount();
  dialogs.form.showModal();
}

function showCoverPreview(url) {
  const preview = $('[data-cover-preview]');
  preview.hidden = !url;
  if (url) preview.src = url;
  else preview.removeAttribute('src');
  $('[data-cover-empty]').hidden = Boolean(url);
  $('[data-action="remove-cover"]').hidden = !url;
  $('[data-cover-pick-label]').textContent = url ? 'Trocar imagem' : 'Escolher imagem';
}

async function handleCoverFile(file) {
  if (!file) return;
  try {
    const blob = await resizeImage(file, 600, 900);
    state.pendingCover = blob;
    showCoverPreview(URL.createObjectURL(blob));
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function updateStars(preview) {
  const checked = Number($('input[name="rating"]:checked', bookForm).value);
  const value = preview ?? checked;
  $$('[data-stars-input] label[for]:not([for="r0"])').forEach((label, index) => {
    label.classList.toggle('is-on', index < value);
  });
  const texts = ['Sem nota', 'Não gostei', 'Mais ou menos', 'Bom', 'Muito bom', 'Amei'];
  $('[data-stars-text]').textContent = texts[value];
  $('[data-action="clear-rating"]').hidden = checked === 0;
}

function updateNotesCount() {
  $('[data-notes-count]').textContent = bookForm.notes.value.length;
}

function clearFieldErrors() {
  $$('[data-error-for]', bookForm).forEach((el) => { el.hidden = true; });
  $$('[aria-invalid]', bookForm).forEach((el) => el.removeAttribute('aria-invalid'));
}

function showFieldError(field, message) {
  const input = bookForm[field];
  const error = $(`[data-error-for="${field}"]`, bookForm);
  error.textContent = message;
  error.hidden = false;
  error.id = `error-${field}`;
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', error.id);
}

async function saveBook(event) {
  event.preventDefault();
  clearFieldErrors();

  const data = {
    title: bookForm.title.value.trim(),
    author: bookForm.author.value.trim(),
    genre: bookForm.genre.value.trim(),
    status: bookForm.status.value,
    rating: Number(bookForm.rating.value),
    notes: bookForm.notes.value.trim(),
  };

  if (!data.title) showFieldError('title', 'Informe o nome do livro.');
  if (!data.author) showFieldError('author', 'Informe o nome do autor.');
  if (!data.title || !data.author) {
    bookForm[!data.title ? 'title' : 'author'].focus();
    return;
  }

  // usa a mesma escrita de um gênero que já existe ("fantasia" -> "Fantasia")
  const sameGenre = getGenres().find((g) => normalize(g) === normalize(data.genre));
  if (sameGenre) data.genre = sameGenre;
  else if (data.genre) data.genre = data.genre[0].toUpperCase() + data.genre.slice(1);

  const submit = $('[data-submit]');
  submit.disabled = true;
  try {
    let book;
    if (state.editingId) {
      book = await Library.updateBook(state.editingId, data, state.pendingCover);
      replaceBookInState(book);
    } else {
      book = await Library.addBook(data, state.pendingCover || null);
      state.books.push(book);
      state.justAddedId = book.id;
    }
    await loadImages();
    dialogs.form.close();

    if (!state.editingId) resetFilters(); // pra o livro novo aparecer
    renderAll();
    showToast(state.editingId ? 'Alterações salvas.' : `“${book.title}” foi para a estante.`);
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Não foi possível salvar o livro.', 'error');
  } finally {
    submit.disabled = false;
  }
}

// ---------- Excluir ----------

function askDelete() {
  const book = findBook(state.openBookId);
  if (!book) return;
  $('[data-confirm-text]').textContent =
    `“${book.title}” e a foto da capa serão apagados desta biblioteca. Não dá pra desfazer.`;
  dialogs.confirm.showModal();
}

async function confirmDelete() {
  const book = findBook(state.openBookId);
  if (!book) return;
  try {
    await Library.deleteBook(book.id);
    state.books = state.books.filter((b) => b.id !== book.id);
    dialogs.confirm.close();
    await closeDetail({ animate: false });
    renderAll();
    showToast(`“${book.title}” saiu da estante.`);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ---------- Compartilhar no story ----------

async function openShare(kind) {
  const preview = $('[data-share-preview]');
  preview.hidden = true;
  $('[data-share-loading]').hidden = false;
  $('[data-action="share-native"]').hidden = true;
  dialogs.share.showModal();

  try {
    let blob;
    let name;
    if (kind === 'shelf') {
      blob = await createShelfStory(getVisibleBooks(), state.profile, state.images);
      name = 'pixelshelf-estante.png';
    } else {
      const book = findBook(state.openBookId);
      blob = await createBookStory(book, state.images);
      name = `pixelshelf-${slugify(book.title)}.png`;
    }
    state.share = { blob, name };

    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.src = URL.createObjectURL(blob);
    preview.hidden = false;
    $('[data-share-loading]').hidden = true;

    // no celular dá pra mandar direto pro Instagram; no computador, só baixando
    const file = new File([blob], name, { type: 'image/png' });
    const canShare = Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
    $('[data-action="share-native"]').hidden = !canShare;
    $('[data-share-tip]').textContent = canShare
      ? 'Toque em Compartilhar e escolha Instagram > Story.'
      : 'Baixe a imagem e poste pelo celular no seu story.';
  } catch (error) {
    console.error(error);
    dialogs.share.close();
    showToast('Não consegui gerar a imagem. Tente de novo.', 'error');
  }
}

async function shareNative() {
  const { blob, name } = state.share;
  try {
    await navigator.share({ files: [new File([blob], name, { type: 'image/png' })], title: 'PixelShelf' });
  } catch (error) {
    if (error.name !== 'AbortError') showToast('Não deu pra compartilhar. Baixe a imagem.', 'error');
  }
}

function downloadShare() {
  const { blob, name } = state.share;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  showToast('Imagem baixada. Agora é só postar!');
}

function slugify(text) {
  return normalize(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'livro';
}

// ---------- Personalização (foto, nome e frase) ----------

function openCustomize() {
  const { name, avatarId, quote = '', quoteAuthor = '' } = state.profile;
  customizeForm.name.value = name;
  customizeForm.quote.value = quote;
  customizeForm.quoteAuthor.value = quoteAuthor;
  state.pendingAvatar = undefined;
  showAvatarPreview(state.images[avatarId]);
  $(`input[name="theme"][value="${getSavedTheme()}"]`, customizeForm).checked = true;
  dialogs.customize.showModal();
}

// ---------- Temas ----------

function getSavedTheme() {
  return localStorage.getItem('pixelshelf-theme') || 'farm';
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('meta[name="theme-color"]').content = theme === 'dungeon' ? '#1F1A24' : '#F3E5C2';
}

function showAvatarPreview(url) {
  setAvatar($('[data-custom-avatar]'), url);
  $('[data-action="remove-avatar"]').hidden = !url;
}

async function saveCustomize(event) {
  event.preventDefault();
  const submit = $('[data-customize-submit]');
  submit.disabled = true;
  try {
    state.profile = await Library.saveProfile(
      {
        name: customizeForm.name.value.trim(),
        quote: customizeForm.quote.value.trim(),
        quoteAuthor: customizeForm.quoteAuthor.value.trim(),
      },
      { avatar: state.pendingAvatar }
    );
    localStorage.setItem('pixelshelf-theme', customizeForm.theme.value);
    await loadImages();
    renderProfile();
    dialogs.customize.close();
    showToast('Sua biblioteca foi atualizada.');
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Não foi possível salvar.', 'error');
  } finally {
    submit.disabled = false;
  }
}

// ---------- Utilitários ----------

// Diminui a foto antes de salvar, pra não pesar o navegador
async function resizeImage(file, maxWidth, maxHeight) {
  if (/hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) {
    throw new Error('Fotos HEIC (do iPhone) não abrem no navegador. Converta para JPG ou PNG e tente de novo.');
  }
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('Esse arquivo não é uma imagem. Use JPG, PNG ou WebP.');
  }

  const image = await loadImage(file);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#E6DAC2'; // fundo pra PNG transparente
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
}

// Abre a imagem com createImageBitmap e, se não der, com uma <img> comum
async function loadImage(file) {
  try {
    return await createImageBitmap(file);
  } catch {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Não consegui abrir essa imagem. Tente um arquivo JPG, PNG ou WebP.'));
      img.src = url;
    });
  }
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('class', 'icon');
  icon.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', type === 'error' ? '#i-alert' : '#i-check');
  icon.append(use);

  const text = document.createElement('span');
  text.textContent = message;
  toast.append(icon, text);
  $('[data-toasts]').append(toast);

  setTimeout(() => {
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 300);
  }, type === 'error' ? 5000 : 3200);
}

function pixelSprite(name) {
  const { rows, colors } = SPRITES[name];
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${rows[0].length} ${rows.length}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (!colors[char]) return;
      const pixel = document.createElementNS(SVG_NS, 'rect');
      pixel.setAttribute('x', x);
      pixel.setAttribute('y', y);
      pixel.setAttribute('width', 1);
      pixel.setAttribute('height', 1);
      // a cor pode ser trocada pelo CSS (ex.: estrela apagada)
      pixel.style.fill = `var(--sprite-${char}, ${colors[char]})`;
      svg.append(pixel);
    });
  });
  return svg;
}

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

// ---------- Eventos ----------

function setupEvents() {
  const actions = {
    'add-book': () => openForm(),
    'open-customize': openCustomize,
    'share-shelf': () => openShare('shelf'),
    'share-book': () => openShare('book'),
    'share-native': shareNative,
    'share-download': downloadShare,
    'edit-quote': () => {
      openCustomize();
      customizeForm.quote.focus();
    },
    'edit-book': async () => {
      const book = findBook(state.openBookId);
      await closeDetail({ animate: false });
      openForm(book);
    },
    'delete-book': askDelete,
    'confirm-delete': confirmDelete,
    'pick-cover': () => $('[data-cover-input]').click(),
    'remove-cover': () => { state.pendingCover = null; showCoverPreview(null); },
    'clear-rating': () => { $('#r0').checked = true; updateStars(); },
    'remove-avatar': () => { state.pendingAvatar = null; showAvatarPreview(null); },
  };
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button && actions[button.dataset.action]) actions[button.dataset.action]();
  });

  // fechar modais: botão, Esc ou clique fora
  Object.values(dialogs).forEach((dialog) => {
    const close = () => (dialog === dialogs.detail ? closeDetail() : dialog.close());
    $$('[data-close]', dialog).forEach((button) => button.addEventListener('click', close));
    dialog.addEventListener('cancel', (event) => {
      // cancelar a escolha de arquivo também dispara "cancel" e chega aqui; só o Esc do modal deve fechar
      if (event.target !== dialog) return;
      event.preventDefault();
      close();
    });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  });

  $('[data-filter="query"]').addEventListener('input', debounce((event) => {
    state.filter.search = event.target.value;
    renderShelves();
  }, 150));
  $$('input[name="status-filter"]').forEach((radio) => {
    radio.addEventListener('change', () => setStatusFilter(radio.value));
  });
  $$('[data-stat]').forEach((button) => {
    button.addEventListener('click', () => {
      setStatusFilter(button.dataset.stat);
      $('#estante').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });
  $('[data-filter="genre"]').addEventListener('change', (event) => {
    state.filter.genre = event.target.value;
    renderShelves();
  });
  $('[data-filter="sort"]').addEventListener('change', (event) => {
    state.filter.sort = event.target.value;
    localStorage.setItem('pixelshelf-sort', event.target.value);
    renderShelves();
  });

  // arrastar livros com o mouse pra mudar a ordem
  let draggedId = null;
  shelves.addEventListener('dragstart', (event) => {
    const book = event.target.closest('.book');
    if (!book) return;
    draggedId = book.dataset.id;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', draggedId); // o Firefox só arrasta com isso
    book.classList.add('is-dragging');
  });
  shelves.addEventListener('dragover', (event) => {
    if (!draggedId) return;
    event.preventDefault();
    clearDropMarks();
    const target = event.target.closest('.book');
    if (target && target.dataset.id !== draggedId) {
      target.classList.add(dropSide(event, target) === 'after' ? 'drop-after' : 'drop-before');
    }
  });
  shelves.addEventListener('drop', (event) => {
    if (!draggedId) return;
    event.preventDefault();
    const target = event.target.closest('.book');
    // soltou num espaço vazio da prateleira: vai pro fim
    moveBook(draggedId, target ? target.dataset.id : null, target ? dropSide(event, target) : 'after');
  });
  shelves.addEventListener('dragend', () => {
    draggedId = null;
    clearDropMarks();
    $$('.book.is-dragging', shelves).forEach((el) => el.classList.remove('is-dragging'));
  });

  // redesenha as prateleiras quando a tela muda de tamanho
  new ResizeObserver(() => {
    if (calcBooksPerRow() !== state.booksPerRow) renderShelves();
  }).observe(shelves);

  $$('[data-detail-status] input').forEach((radio) => {
    radio.addEventListener('change', () => changeStatus(radio.value));
  });

  bookForm.addEventListener('submit', saveBook);
  bookForm.notes.addEventListener('input', updateNotesCount);
  $('[data-cover-input]').addEventListener('change', (event) => {
    handleCoverFile(event.target.files[0]);
    event.target.value = '';
  });
  $$('input[name="rating"]', bookForm).forEach((radio) => radio.addEventListener('change', () => updateStars()));
  $$('[data-stars-input] label[for]').forEach((label, index) => {
    label.addEventListener('mouseenter', () => updateStars(index));
  });
  $('[data-stars-input]').addEventListener('mouseleave', () => updateStars());

  const dropzone = $('[data-dropzone]');
  dropzone.addEventListener('dragover', (event) => {
    event.preventDefault();
    dropzone.classList.add('is-dragging');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragging'));
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('is-dragging');
    handleCoverFile(event.dataTransfer.files[0]);
  });

  customizeForm.addEventListener('submit', saveCustomize);
  // escolher o tema já mostra como fica; se cancelar, volta pro tema salvo
  $$('input[name="theme"]', customizeForm).forEach((radio) => {
    radio.addEventListener('change', () => applyTheme(radio.value));
  });
  dialogs.customize.addEventListener('close', () => applyTheme(getSavedTheme()));
  $('[data-avatar-input]').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      state.pendingAvatar = await resizeImage(file, 400, 400);
      showAvatarPreview(URL.createObjectURL(state.pendingAvatar));
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
}

init();
