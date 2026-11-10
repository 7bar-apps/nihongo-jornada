// Armazenamento de progresso. Nesta tarefa é uma versão mínima funcional;
// a Tarefa 6 adiciona testes e o adaptador injetável makeStore(backend).
import { emptyProgress } from './progress.js';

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

export async function loadProgress() {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      tx.onsuccess = () => resolve(tx.result || emptyProgress());
      tx.onerror = () => resolve(emptyProgress());
    });
  } catch {
    return emptyProgress(); // ex.: aba privada sem IndexedDB
  }
}

export async function saveProgress(state) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(state, KEY);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* silencioso: progresso é conveniência, não pode quebrar o app */
  }
}
