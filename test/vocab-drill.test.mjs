import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildVocabDrill } from '../app/src/engine/session-builder.js';
import { emptyProgress } from '../app/src/progress.js';

const v = (id, kanji, kana, pt) => ({ id, kanji, kana, pt });
const itens = [v('a', '人', 'ひと', 'pessoa'), v('b', undefined, 'アニメ', 'anime'), v('c', '本', 'ほん', 'livro')];

test('um desafio por item de vocabulário', () => {
  const s = buildVocabDrill(itens, emptyProgress(), {});
  assert.equal(s.length, 3);
  assert.deepEqual(new Set(s.map((d) => d.itemId)), new Set(['a', 'b', 'c']));
});

test('ignora kana e itens sem pt', () => {
  const kana = { id: 'hira-a', char: 'あ', romaji: 'a' };
  const semPt = { id: 'x', kana: 'く', kanji: '区' };
  const s = buildVocabDrill([...itens, kana, semPt], emptyProgress(), {});
  assert.equal(s.length, 3);
});

test('respeita length', () => {
  const s = buildVocabDrill(itens, emptyProgress(), { length: 2 });
  assert.equal(s.length, 2);
});

test('só gera desafios de vocabulário (mcq/flash)', () => {
  const s = buildVocabDrill(itens, emptyProgress(), {});
  for (const d of s) assert.ok(['mcq', 'flash'].includes(d.kind));
});
