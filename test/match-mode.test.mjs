import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePick } from '../app/src/modes/match.js';

const round = () => ({ pairs: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], matched: [] });

test('par correto: correct true e remaining diminui', () => {
  const r = evaluatePick(round(), 'a', 'a');
  assert.equal(r.correct, true);
  assert.equal(r.remaining, 2);
});

test('par errado: correct false, remaining inalterado', () => {
  const r = evaluatePick(round(), 'a', 'b');
  assert.equal(r.correct, false);
  assert.equal(r.remaining, 3);
});

test('último par zera remaining', () => {
  const ro = { pairs: [{ id: 'a' }, { id: 'b' }], matched: ['a'] };
  const r = evaluatePick(ro, 'b', 'b');
  assert.equal(r.correct, true);
  assert.equal(r.remaining, 0);
});

test('reparear item já pareado não conta de novo', () => {
  const ro = { pairs: [{ id: 'a' }, { id: 'b' }], matched: ['a'] };
  const r = evaluatePick(ro, 'a', 'a');
  assert.equal(r.correct, false); // já estava pareado
  assert.equal(r.remaining, 1);
});
