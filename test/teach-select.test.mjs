import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectNewItems } from '../app/src/engine/session-builder.js';
import { emptyProgress, recordResult } from '../app/src/progress.js';

const items = [
  { id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' },
  { id: 'b', kanji: '男', kana: 'おとこ', pt: 'homem' },
  { id: 'c', kanji: '女', kana: 'おんな', pt: 'mulher' },
];

test('seleciona só itens nunca estudados', () => {
  const state = recordResult(emptyProgress(), 'a', true, 0); // 'a' já estudado
  const novos = selectNewItems(items, state, 10);
  assert.deepEqual(novos.map((i) => i.id), ['b', 'c']);
});

test('respeita o limite (cap)', () => {
  const novos = selectNewItems(items, emptyProgress(), 2);
  assert.equal(novos.length, 2);
});

test('sem itens novos devolve lista vazia', () => {
  let state = emptyProgress();
  for (const it of items) state = recordResult(state, it.id, true, 0);
  assert.deepEqual(selectNewItems(items, state, 10), []);
});
