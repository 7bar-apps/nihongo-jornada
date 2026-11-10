// Armazenamento de progresso. A lógica (makeStore) é pura e testável com
// qualquer "backend"; o backend padrão usa IndexedDB no navegador.
import { emptyProgress } from './progress.js';

// Cria um store sobre um backend { load():Promise<state|null>, save(state):Promise<void> }.
// Nunca propaga erro: progresso é conveniência, não pode quebrar o app.
export function makeStore(backend) {
  return {
    async load() {
      try {
        const s = await backend.load();
        return s || emptyProgress();
      } catch {
        return emptyProgress();
      }
    },
    async save(state) {
      try {
        await backend.save(state);
      } catch {
        /* silencioso (ex.: aba privada sem IndexedDB) */
      }
    },
  };
}

// --- Backend IndexedDB (só no navegador) ---
const DB = 'nihongo';
const STORE = 'progress';
const KEY = 'state';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const idbBackend = {
  async load() {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      tx.onsuccess = () => resolve(tx.result || null);
      tx.onerror = () => reject(tx.error);
    });
  },
  async save(state) {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(state, KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  },
};

const store = makeStore(idbBackend);
export const loadProgress = () => store.load();
export const saveProgress = (state) => store.save(state);
