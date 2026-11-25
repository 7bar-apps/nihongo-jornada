import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trilhaModel } from '../app/src/engine/trilha.js';

const stops = [
  { id: 'a-1', tipo: 'licao' },
  { id: 'a-2', tipo: 'licao' },
  { id: 'a-desafio', tipo: 'desafio' },
  { id: 'b-1', tipo: 'licao' },
];
const status = { 'a-1': 'concluida', 'a-2': 'disponivel', 'a-desafio': 'bloqueada', 'b-1': 'bloqueada' };

test('ordem e estado seguem stops + statusMap', () => {
  const m = trilhaModel(stops, status, 'a-2');
  assert.deepEqual(m.map((r) => r.stopId), ['a-1', 'a-2', 'a-desafio', 'b-1']);
  assert.deepEqual(m.map((r) => r.estado), ['concluida', 'disponivel', 'bloqueada', 'bloqueada']);
});
test('ehDesafio marca o Desafio', () => {
  const m = trilhaModel(stops, status, 'a-2');
  assert.deepEqual(m.map((r) => r.ehDesafio), [false, false, true, false]);
});
test('atual marcado pelo id', () => {
  const m = trilhaModel(stops, status, 'a-2');
  assert.deepEqual(m.map((r) => r.atual), [false, true, false, false]);
});
test('offset cicla (zig-zag) e é estável', () => {
  const m = trilhaModel(stops, status, 'a-2');
  assert.deepEqual(m.map((r) => r.offset), [0, 1, 2, 3]);
  const longo = trilhaModel(Array.from({ length: 7 }, (_, i) => ({ id: 'x' + i, tipo: 'licao' })), {}, null);
  assert.deepEqual(longo.map((r) => r.offset), [0, 1, 2, 3, 4, 0, 1]);
});
test('estado ausente no mapa vira bloqueada', () => {
  const m = trilhaModel([{ id: 'z', tipo: 'licao' }], {}, null);
  assert.equal(m[0].estado, 'bloqueada');
});
