import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolverTema } from '../app/src/engine/tema.js';
import { emptyProgress } from '../app/src/progress.js';

test('auto segue o sistema', () => {
  assert.equal(resolverTema('auto', true), 'escuro');
  assert.equal(resolverTema('auto', false), 'claro');
});
test('claro/escuro forçam, ignorando o sistema', () => {
  assert.equal(resolverTema('claro', true), 'claro');
  assert.equal(resolverTema('escuro', false), 'escuro');
});
test('valor desconhecido/undefined = auto', () => {
  assert.equal(resolverTema(undefined, true), 'escuro');
  assert.equal(resolverTema('xyz', false), 'claro');
});
test('defaults de settings: tema auto e som desligado', () => {
  const s = emptyProgress().settings;
  assert.equal(s.tema, 'auto');
  assert.equal(s.som, false);
  assert.equal(s.romaji, true);
});
