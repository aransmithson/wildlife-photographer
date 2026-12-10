// ---------------------------------------------------------------------------
// IndexedDB Photo Scrapbook Persistence (stores captured JPEGs + ratings + EXIF)
// Gracefully falls back to in-memory storage if IndexedDB is unavailable.
// ---------------------------------------------------------------------------
const DB_NAME = 'wildframe_scrapbook_v1';
const STORE_PHOTOS = 'photos';

let dbPromise = null;
const memoryPhotos = [];

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
          db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function loadAllPhotos() {
  const db = await openDB();
  if (!db) return [...memoryPhotos];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const store = tx.objectStore(STORE_PHOTOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []).sort((a, b) => b.createdAt - a.createdAt);
        resolve(list);
      };
      req.onerror = () => resolve([...memoryPhotos]);
    } catch {
      resolve([...memoryPhotos]);
    }
  });
}

export async function savePhotoRecord(record) {
  const db = await openDB();
  if (!db) {
    memoryPhotos.unshift(record);
    return true;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      tx.objectStore(STORE_PHOTOS).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => {
        memoryPhotos.unshift(record);
        resolve(false);
      };
    } catch {
      memoryPhotos.unshift(record);
      resolve(false);
    }
  });
}

export async function deletePhotoRecord(id) {
  const idx = memoryPhotos.findIndex((p) => p.id === id);
  if (idx !== -1) memoryPhotos.splice(idx, 1);
  const db = await openDB();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      tx.objectStore(STORE_PHOTOS).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function clearAllPhotos() {
  memoryPhotos.length = 0;
  const db = await openDB();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      tx.objectStore(STORE_PHOTOS).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
