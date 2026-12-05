import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writableForm } from '../app/src/modes/escrita-drill.js';

test('kanji vira guia; kana é a leitura', () => {
  const f = writableForm({ id: 'a', kanji: '本', kana: 'ほん', pt: 'livro' });
  assert.equal(f.guia, '本');
  assert.equal(f.leitura, 'ほん');
  assert.equal(f.pt, 'livro');
});

test('estrangeirismo só com kana usa o kana como guia', () => {
  const f = writableForm({ id: 'b', kana: 'アニメ', pt: 'anime' });
  assert.equal(f.guia, 'アニメ');
  assert.equal(f.leitura, undefined);
});

test('kana puro (char) vira guia', () => {
  const f = writableForm({ id: 'hira-a', char: 'あ', romaji: 'a' });
  assert.equal(f.guia, 'あ');
  assert.equal(f.som, 'あ');
});

test('sem forma escrevível retorna null', () => {
  assert.equal(writableForm({ id: 'x', pt: 'nada' }), null);
});
