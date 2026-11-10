import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeStore } from '../app/src/storage.js';
import { emptyProgress, recordResult } from '../app/src/progress.js';

// Backend em memória para testar a lógica sem IndexedDB.
function memBackend() {
  let saved = null;
  return {
    async load() { return saved; },
    async save(state) { saved = state; },
  };
}

function backendQueFalha() {
  return {
    async load() { throw new Error('sem IndexedDB'); },
    async save() { throw new Error('sem IndexedDB'); },
  };
}

test('save depois load devolve o mesmo estado', async () => {
  const store = makeStore(memBackend());
  const estado = recordResult(emptyProgress(), 'x', true, 0);
  await store.save(estado);
  const lido = await store.load();
  assert.deepEqual(lido, estado);
});

test('load em backend vazio devolve emptyProgress', async () => {
  const store = makeStore(memBackend());
  assert.deepEqual(await store.load(), emptyProgress());
});

test('load em backend que lança devolve emptyProgress (ex.: aba privada)', async () => {
  const store = makeStore(backendQueFalha());
  assert.deepEqual(await store.load(), emptyProgress());
});

test('save em backend que lança não propaga erro', async () => {
  const store = makeStore(backendQueFalha());
  await assert.doesNotReject(store.save(emptyProgress()));
});
