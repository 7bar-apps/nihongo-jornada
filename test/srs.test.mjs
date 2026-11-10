import { test } from 'node:test';
import assert from 'node:assert/strict';
import { intervalForBox, nextBox, isDue, dueQueue } from '../app/src/srs.js';

test('intervalForBox devolve os intervalos de Leitner', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(intervalForBox), [0, 1, 3, 7, 16]);
});

test('acerto sobe de caixa, erro zera, com tetos', () => {
  assert.equal(nextBox(2, true), 3);
  assert.equal(nextBox(4, true), 4); // não passa do teto
  assert.equal(nextBox(3, false), 0);
  assert.equal(nextBox(0, false), 0); // piso
});

test('isDue compara dueAt com now', () => {
  assert.equal(isDue({ box: 1, dueAt: 10 }, 20), true);
  assert.equal(isDue({ box: 1, dueAt: 30 }, 20), false);
  assert.equal(isDue({ box: 1, dueAt: 20 }, 20), true); // igual = vencido
});

test('dueQueue limita itens novos a maxNew', () => {
  const novos = Array.from({ length: 30 }, (_, i) => ({ id: i, box: 0, dueAt: 0 }));
  assert.equal(dueQueue(novos, 100, 10).length, 10);
});

test('dueQueue inclui todas as revisões vencidas além dos novos', () => {
  const cards = [
    { id: 'r1', box: 2, dueAt: 0 },
    { id: 'r2', box: 3, dueAt: 50 },
    { id: 'n1', box: 0, dueAt: 0 },
    { id: 'futuro', box: 1, dueAt: 999 }, // não vencido
  ];
  const q = dueQueue(cards, 100, 10);
  const ids = q.map((c) => c.id);
  assert.ok(ids.includes('r1') && ids.includes('r2') && ids.includes('n1'));
  assert.ok(!ids.includes('futuro'));
});
