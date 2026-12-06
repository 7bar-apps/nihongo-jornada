import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildVocabDrill, buildEscritaDrill } from '../app/src/engine/session-builder.js';
import { emptyProgress } from '../app/src/progress.js';

const v = (id, kanji, kana, pt) => ({ id, kanji, kana, pt });
const palavras = [
  v('a', '人', 'ひと', 'pessoa'),
  v('b', '男', 'おとこ', 'homem'),
  v('c', '女', 'おんな', 'mulher'),
  v('d', '子', 'こ', 'criança'),
];
const kana = ['a', 'i', 'u'].map((r, i) => ({ id: `hira-${r}`, char: 'あいう'[i], romaji: r, tipo: 'hiragana' }));
const strokes = {
  'あ': { vb: '0 0 109 109', tracos: ['M10 10 L50 50'] },
  '人': { vb: '0 0 109 109', tracos: ['M10 10 L50 50', 'M50 10 L10 50'] },
};

test('vocab drill: só desafios de vocabulário (sem escrita)', () => {
  const s = buildVocabDrill({ novos: palavras, revisao: [] }, emptyProgress(), { length: 10 });
  assert.ok(s.length > 0);
  assert.ok(s.every((d) => d.kind !== 'escrever' && d.kind !== 'escrever-palavra'));
});

test('vocab drill: respeita length', () => {
  const s = buildVocabDrill({ novos: palavras, revisao: [] }, emptyProgress(), { length: 2 });
  assert.ok(s.length <= 2);
});

test('vocab drill: lição só de kana (sem palavras) => vazio', () => {
  const s = buildVocabDrill({ novos: kana, revisao: [] }, emptyProgress(), { length: 10 });
  assert.deepEqual(s, []);
});

test('vocab drill: inclui palavras de itens.palavras (módulo kana)', () => {
  const s = buildVocabDrill({ novos: kana, revisao: [], palavras }, emptyProgress(), { length: 10 });
  assert.ok(s.length > 0);
});

test('escrita drill: só desafios de escrita, só com traços', () => {
  const s = buildEscritaDrill({ novos: [palavras[0], palavras[1]] }, strokes, {});
  assert.ok(s.length > 0);
  assert.ok(s.every((d) => d.kind === 'escrever' || d.kind === 'escrever-palavra'));
});

test('escrita drill: sem dados de traço => vazio', () => {
  const s = buildEscritaDrill({ novos: palavras }, {}, {});
  assert.deepEqual(s, []);
});
