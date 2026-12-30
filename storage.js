// Salvar e buscar dados.
// Textos ficam no localStorage e imagens no IndexedDB (o localStorage é pequeno pra fotos).
// Se o IndexedDB estiver bloqueado (janela anônima, prévia do editor...), as imagens
// vão pro localStorage mesmo, com menos espaço.
// Pra usar um banco depois (Supabase, Firebase), é só trocar as funções daqui.

const BOOKS_KEY = 'pixelshelf-books';
const PROFILE_KEY = 'pixelshelf-profile';
const IMAGE_PREFIX = 'pixelshelf-img-';

let db = null; // fica null quando o IndexedDB não funciona
const imageUrls = {}; // id da imagem -> url

function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error('Não deu pra salvar: o armazenamento do navegador está cheio ou bloqueado.');
  }
}

// ---------- IndexedDB (imagens) ----------

function openImageDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('pixelshelf', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function imageRequest(mode, action) {
  return new Promise((resolve, reject) => {
    const store = db.transaction('images', mode).objectStore('images');
    const request = action(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function saveImage(blob) {
  const id = newId();
  if (db) {
    await imageRequest('readwrite', (store) => store.put(blob, id));
  } else {
    try {
      localStorage.setItem(IMAGE_PREFIX + id, await blobToDataUrl(blob));
    } catch {
      throw new Error('Não deu pra salvar a imagem: o armazenamento do navegador está cheio ou bloqueado.');
    }
  }
  return id;
}

async function deleteImage(id) {
  if (!id) return;
  if (imageUrls[id]?.startsWith('blob:')) URL.revokeObjectURL(imageUrls[id]);
  delete imageUrls[id];
  if (db) await imageRequest('readwrite', (store) => store.delete(id));
  else localStorage.removeItem(IMAGE_PREFIX + id);
}

// ---------- Funções usadas pelo script.js ----------

const Library = {
  async init() {
    try {
      db = await openImageDB();
    } catch (error) {
      console.warn('IndexedDB indisponível, imagens vão pro localStorage.', error);
      db = null;
    }
  },

  async getImageUrl(id) {
    if (!id) return null;
    if (!db) return localStorage.getItem(IMAGE_PREFIX + id);
    if (!imageUrls[id]) {
      const blob = await imageRequest('readonly', (store) => store.get(id));
      if (!blob) return null;
      imageUrls[id] = URL.createObjectURL(blob);
    }
    return imageUrls[id];
  },

  // ----- Livros -----

  async getBooks() {
    return readJSON(BOOKS_KEY, []);
  },

  async addBook(data, coverBlob) {
    const now = new Date().toISOString();
    const book = {
      id: newId(),
      ...data,
      coverId: coverBlob ? await saveImage(coverBlob) : null,
      createdAt: now,
      updatedAt: now,
      startedAt: null,
      finishedAt: null,
    };
    trackReadingDates(book, null);

    const books = readJSON(BOOKS_KEY, []);
    books.push(book);
    writeJSON(BOOKS_KEY, books);
    return book;
  },

  // coverBlob: undefined mantém a capa, null remove
  async updateBook(id, changes, coverBlob) {
    const books = readJSON(BOOKS_KEY, []);
    const index = books.findIndex((b) => b.id === id);
    if (index === -1) throw new Error('Esse livro não existe mais. Atualize a página.');

    const old = books[index];
    const book = { ...old, ...changes, updatedAt: new Date().toISOString() };
    trackReadingDates(book, old.status);

    if (coverBlob !== undefined) {
      book.coverId = coverBlob ? await saveImage(coverBlob) : null;
    }

    books[index] = book;
    writeJSON(BOOKS_KEY, books);

    if (coverBlob !== undefined) await deleteImage(old.coverId);
    return book;
  },

  async deleteBook(id) {
    const books = readJSON(BOOKS_KEY, []);
    const book = books.find((b) => b.id === id);
    writeJSON(BOOKS_KEY, books.filter((b) => b.id !== id));
    if (book) await deleteImage(book.coverId);
  },

  // Salva a ordem escolhida arrastando os livros (ids na ordem nova)
  async saveOrder(ids) {
    const positions = new Map(ids.map((id, index) => [id, index]));
    const books = readJSON(BOOKS_KEY, []);
    books.forEach((book) => {
      if (positions.has(book.id)) book.position = positions.get(book.id);
    });
    writeJSON(BOOKS_KEY, books);
    return books;
  },

  // ----- Perfil -----

  async getProfile() {
    return readJSON(PROFILE_KEY, { name: '', avatarId: null });
  },

  async saveProfile(data, images = {}) {
    const old = await Library.getProfile();
    const profile = { ...old, ...data };

    if (images.avatar !== undefined) {
      profile.avatarId = images.avatar ? await saveImage(images.avatar) : null;
    }

    writeJSON(PROFILE_KEY, profile);

    if (images.avatar !== undefined) await deleteImage(old.avatarId);
    return profile;
  },
};

// Guarda quando começou e terminou de ler (útil pra uma meta de leitura no futuro)
function trackReadingDates(book, previousStatus) {
  if (book.status === previousStatus) return;
  const now = new Date().toISOString();
  if (book.status === 'reading' && !book.startedAt) book.startedAt = now;
  book.finishedAt = book.status === 'read' ? now : null;
}
