import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strokeOk, tracosVisiveis } from '../app/src/engine/stroke.js';

// Traço-alvo horizontal, da esquerda (10,10) para a direita (90,10).
const alvo = [{ x: 10, y: 10 }, { x: 50, y: 10 }, { x: 90, y: 10 }];

test('strokeOk aceita um traço que segue o alvo (extremos e direção)', () => {
  const desenhado = [{ x: 12, y: 12 }, { x: 50, y: 11 }, { x: 88, y: 12 }];
  assert.equal(strokeOk(desenhado, alvo), true);
});

test('strokeOk recusa um traço invertido (direção/extremos oposto)', () => {
  const desenhado = [{ x: 88, y: 12 }, { x: 50, y: 11 }, { x: 12, y: 12 }];
  assert.equal(strokeOk(desenhado, alvo), false);
});

test('strokeOk recusa um traço longe do alvo', () => {
  const desenhado = [{ x: 10, y: 10 }, { x: 90, y: 90 }];
  assert.equal(strokeOk(desenhado, alvo), false);
});

test('strokeOk recusa dados insuficientes', () => {
  assert.equal(strokeOk([{ x: 10, y: 10 }], alvo), false);
  assert.equal(strokeOk([], alvo), false);
});

test('tracosVisiveis — sombra: todos fantasma, alvo avança com os feitos', () => {
  assert.deepEqual(tracosVisiveis(4, 'sombra', 0), { solidos: [], fantasmas: [0, 1, 2, 3], alvoAtual: 0 });
  assert.deepEqual(tracosVisiveis(4, 'sombra', 2), { solidos: [0, 1], fantasmas: [2, 3], alvoAtual: 2 });
});

test('tracosVisiveis — faltantes: metade já sólida, aluno completa o resto', () => {
  assert.deepEqual(tracosVisiveis(4, 'faltantes', 0), { solidos: [0, 1], fantasmas: [2, 3], alvoAtual: 2 });
  assert.deepEqual(tracosVisiveis(4, 'faltantes', 1), { solidos: [0, 1, 2], fantasmas: [3], alvoAtual: 3 });
});

test('tracosVisiveis — concluído: alvoAtual é null', () => {
  assert.equal(tracosVisiveis(2, 'sombra', 2).alvoAtual, null);
  assert.equal(tracosVisiveis(4, 'faltantes', 2).alvoAtual, null);
});
