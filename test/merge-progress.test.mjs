import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeProgress } from '../app/src/engine/merge-progress.js';

test('cards: mantém o mais avançado (maior box)', () => {
  const local = { cards: { a: { box: 1, acertos: 1 }, b: { box: 3 } } };
  const nuvem = { cards: { a: { box: 2, acertos: 2 }, c: { box: 0 } } };
  const r = mergeProgress(local, nuvem);
  assert.equal(r.cards.a.box, 2); // nuvem mais avançada
  assert.equal(r.cards.b.box, 3); // só local
  assert.equal(r.cards.c.box, 0); // só nuvem
});

test('paradas: concluída se qualquer lado concluiu; melhorPct é o maior', () => {
  const local = { paradas: { p1: { concluida: true, melhorPct: 80 }, p2: { concluida: false, melhorPct: 50 } } };
  const nuvem = { paradas: { p1: { concluida: false, melhorPct: 90 } } };
  const r = mergeProgress(local, nuvem);
  assert.equal(r.paradas.p1.concluida, true);
  assert.equal(r.paradas.p1.melhorPct, 90);
  assert.equal(r.paradas.p2.concluida, false);
  assert.equal(r.paradas.p2.melhorPct, 50);
});

test('settings: os da nuvem prevalecem', () => {
  const local = { settings: { romaji: true, outro: 1 } };
  const nuvem = { settings: { romaji: false } };
  const r = mergeProgress(local, nuvem);
  assert.equal(r.settings.romaji, false);
  assert.equal(r.settings.outro, 1);
});

test('tolera estados vazios/ausentes', () => {
  const r = mergeProgress(undefined, { cards: { x: { box: 1 } } });
  assert.equal(r.cards.x.box, 1);
  assert.deepEqual(mergeProgress({}, {}), { cards: {}, paradas: {}, settings: {}, tempo: {}, sessoes: [], simulados: [] });
});
