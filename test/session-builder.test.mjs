import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSession } from '../app/src/engine/session-builder.js';
import { emptyProgress } from '../app/src/progress.js';

const items = [
  { id: 'a', kanji: '人', kana: 'ひと', pt: 'pessoa' },
  { id: 'b', kanji: '男', kana: 'おとこ', pt: 'homem' },
  { id: 'c', kanji: '女', kana: 'おんな', pt: 'mulher' },
  { id: 'd', kanji: '子供', kana: 'こども', pt: 'criança' },
  { id: 'e', kana: 'アニメ', pt: 'anime' }, // sem kanji
];
const frases = [
  { id: 'f1', template: '私は{0}です', furigana: 'わたしは{0}です', resposta: '学生', opcoes: ['学生', '先生', '医者'], pt: 'Eu sou estudante.' },
];

test('monta no máximo `length` desafios', () => {
  const s = buildSession(items, frases, emptyProgress(), 0, { length: 3 });
  assert.equal(s.length, 3);
});

test('todo desafio tem itemId e kind conhecido', () => {
  const s = buildSession(items, frases, emptyProgress(), 0, { length: 20 });
  const kinds = new Set(['mcq', 'fill', 'flash']);
  for (const d of s) {
    assert.ok(d.itemId, 'faltou itemId');
    assert.ok(kinds.has(d.kind), 'kind inesperado: ' + d.kind);
  }
});

test('desafio mcq tem a resposta entre as opcoes, sem repetir', () => {
  const s = buildSession(items, frases, emptyProgress(), 0, { length: 20 });
  for (const d of s.filter((x) => x.kind === 'mcq')) {
    assert.ok(d.opcoes.includes(d.resposta));
    assert.equal(new Set(d.opcoes).size, d.opcoes.length);
  }
});

test('desafio fill carrega template e opcoes com a resposta', () => {
  const s = buildSession(items, frases, emptyProgress(), 0, { length: 20 });
  const fill = s.find((x) => x.kind === 'fill');
  if (fill) {
    assert.match(fill.template, /\{0\}/);
    assert.ok(fill.opcoes.includes(fill.resposta));
  }
});

test('rng diferente muda a ordem/seleção (re-sorteio)', () => {
  let i = 0;
  const rngA = () => ((i = (i + 1) % 97), i / 97);
  let j = 50;
  const rngB = () => ((j = (j + 7) % 97), j / 97);
  const a = buildSession(items, frases, emptyProgress(), 0, { length: 5, rng: rngA });
  const b = buildSession(items, frases, emptyProgress(), 0, { length: 5, rng: rngB });
  assert.notDeepEqual(a.map((d) => d.kind + d.itemId), b.map((d) => d.kind + d.itemId));
});

test('sessão sem frases ainda funciona (só itens)', () => {
  const s = buildSession(items, [], emptyProgress(), 0, { length: 4 });
  assert.equal(s.length, 4);
  assert.ok(s.every((d) => d.kind !== 'fill'));
});
