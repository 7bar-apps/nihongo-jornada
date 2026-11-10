import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teachOptions } from '../app/src/engine/session-builder.js';

const items = [
  { id: 'a', pt: 'pessoa' },
  { id: 'b', pt: 'homem' },
  { id: 'c', pt: 'mulher' },
  { id: 'd', pt: 'criança' },
  { id: 'e', pt: 'amigo' },
];

test('inclui a tradução correta', () => {
  const op = teachOptions(items[0], items);
  assert.ok(op.includes('pessoa'));
});

test('no máximo 4 opções, sem repetição', () => {
  const op = teachOptions(items[0], items);
  assert.ok(op.length >= 2 && op.length <= 4);
  assert.equal(new Set(op).size, op.length);
});

test('com poucos itens, menos opções (mas inclui a correta)', () => {
  const op = teachOptions(items[0], [items[0], items[1]]);
  assert.equal(op.length, 2);
  assert.ok(op.includes('pessoa'));
});
