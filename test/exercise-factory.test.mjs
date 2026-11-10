import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMatchRound, buildFlashcardQueue } from '../app/src/engine/exercise-factory.js';
import { emptyProgress, recordResult } from '../app/src/progress.js';

test('kanji-pt ignora itens sem kanji', () => {
  const items = [
    { id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' },
    { id: 'b', kana: 'アニメ', pt: 'anime' }, // sem kanji
  ];
  const r = buildMatchRound(items, { side: 'kanji-pt', size: 6 });
  assert.equal(r.pairs.length, 1);
  assert.equal(r.pairs[0].left, '人');
  assert.equal(r.pairs[0].right, 'pessoa');
});

test('size reduz ao número de itens disponíveis', () => {
  const items = [
    { id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' },
    { id: 'b', kanji: '男', kana: 'おとこ', pt: 'homem' },
  ];
  assert.equal(buildMatchRound(items, { side: 'kanji-pt', size: 6 }).pairs.length, 2);
});

test('kanji-kana usa kana como par', () => {
  const r = buildMatchRound([{ id: 'a', kanji: '人', kana: 'ひと', pt: 'p' }], { side: 'kanji-kana', size: 6 });
  assert.equal(r.pairs[0].left, '人');
  assert.equal(r.pairs[0].right, 'ひと');
});

test('word-pt usa kanji quando existe, senão kana', () => {
  const items = [
    { id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' },
    { id: 'b', kana: 'アニメ', pt: 'anime' },
  ];
  const r = buildMatchRound(items, { side: 'word-pt', size: 6 });
  const bLeft = r.pairs.find((p) => p.id === 'b').left;
  assert.equal(bLeft, 'アニメ');
});

test('não repete o mesmo item em dois pares', () => {
  const items = [
    { id: 'a', kanji: '人', kana: 'ひと', pt: 'p' },
    { id: 'b', kanji: '男', kana: 'おとこ', pt: 'h' },
  ];
  const ids = buildMatchRound(items, { side: 'kanji-pt', size: 6 }).pairs.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('buildFlashcardQueue limita novos a maxNew', () => {
  const items = Array.from({ length: 30 }, (_, i) => ({ id: 'k' + i, kana: 'あ', pt: 'x' }));
  const q = buildFlashcardQueue(items, emptyProgress(), 100, 10);
  assert.equal(q.length, 10);
});

test('buildFlashcardQueue inclui revisão vencida já estudada', () => {
  const items = [{ id: 'x', kana: 'あ', pt: 'a' }, { id: 'y', kana: 'い', pt: 'i' }];
  // 'x' estudado e vencido no futuro de now; forçamos now bem à frente
  let state = recordResult(emptyProgress(), 'x', true, 0); // dueAt = 1 dia
  const q = buildFlashcardQueue(items, state, 10 * 86400000, 10);
  assert.ok(q.map((c) => c.id).includes('x'));
});
