import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mostrarDoacaoFim } from '../app/src/engine/doacao-fim.js';

test('mostra só ao concluir a unidade (desafio) pela 1ª vez', () => {
  assert.equal(mostrarDoacaoFim({ stop: { tipo: 'desafio' }, concluida: true, jaConcluida: false }), true);
});
test('não mostra em lição comum', () => {
  assert.equal(mostrarDoacaoFim({ stop: { tipo: 'licao' }, concluida: true, jaConcluida: false }), false);
});
test('não mostra ao refazer unidade já concluída', () => {
  assert.equal(mostrarDoacaoFim({ stop: { tipo: 'desafio' }, concluida: true, jaConcluida: true }), false);
});
test('não mostra se o desafio não foi concluído', () => {
  assert.equal(mostrarDoacaoFim({ stop: { tipo: 'desafio' }, concluida: false, jaConcluida: false }), false);
});
