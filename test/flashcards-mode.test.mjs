import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance } from '../app/src/modes/flashcards.js';

test('acerto avança o índice', () => {
  const r = advance(['a', 'b'], 0, true);
  assert.equal(r.nextIndex, 1);
  assert.equal(r.done, false);
  assert.equal(r.queue.length, 2);
});

test('último card marca done', () => {
  const r = advance(['a', 'b'], 1, true);
  assert.equal(r.nextIndex, 2);
  assert.equal(r.done, true);
});

test('erro recoloca o card no fim da fila', () => {
  const r = advance(['a', 'b'], 0, false);
  assert.equal(r.queue.length, 3);
  assert.equal(r.queue[r.queue.length - 1], 'a');
  assert.equal(r.done, false);
});

test('erro no último card não termina (ainda há o recolocado)', () => {
  const r = advance(['a'], 0, false);
  assert.equal(r.done, false);
  assert.equal(r.queue.length, 2);
});
